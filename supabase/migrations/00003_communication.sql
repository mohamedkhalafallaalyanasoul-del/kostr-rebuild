-- KOSTR Phase 3 foundation: booking conversations and private notifications.
-- Conversations are created automatically for each booking. No payment or escrow
-- semantics are implied by the existence of a conversation.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  created_at timestamptz not null default now()
);
alter table public.conversations enable row level security;

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
alter table public.conversation_members enable row level security;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at desc);
alter table public.messages enable row level security;

create policy "Conversation members can read conversations"
  on public.conversations for select to authenticated
  using (exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = id and cm.user_id = (select auth.uid())
  ));

create policy "Users can read their own conversation memberships"
  on public.conversation_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Conversation members can read messages"
  on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = conversation_id and cm.user_id = (select auth.uid())
  ));

create policy "Conversation members can send their own messages"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversation_id and cm.user_id = (select auth.uid())
    )
  );

revoke all on public.conversations, public.conversation_members, public.messages from anon, authenticated;
grant select on public.conversations, public.conversation_members, public.messages to authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;

create or replace function public.create_booking_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conversation_id uuid;
begin
  insert into public.conversations (booking_id)
  values (new.id)
  returning id into v_conversation_id;

  insert into public.conversation_members (conversation_id, user_id)
  values (v_conversation_id, new.sender_id), (v_conversation_id, new.traveler_id)
  on conflict do nothing;

  return new;
end;
$$;

revoke all on function public.create_booking_conversation() from public, anon, authenticated;
create trigger bookings_create_conversation
  after insert on public.bookings
  for each row execute function public.create_booking_conversation();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_type text not null check (length(btrim(notification_type)) between 1 and 80),
  title text not null check (length(btrim(title)) between 1 and 160),
  body text not null default '' check (length(body) <= 2000),
  target_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;

create policy "Users can read their own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can mark their own notifications as read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.create_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text default '',
  p_target_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values (p_user_id, p_type, p_title, coalesce(p_body, ''), p_target_path)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.create_notification(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_notification(uuid, text, text, text, text) to service_role;


-- Notify both booking parties when a booking is created.
create or replace function public.notify_booking_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values
    (new.sender_id, 'booking_created', 'تم إنشاء حجز جديد', 'تم قبول العرض وإنشاء حجز بانتظار الدفع.', '/bookings'),
    (new.traveler_id, 'booking_created', 'تم إنشاء حجز جديد', 'وافق المرسل على عرضك وتم إنشاء حجز بانتظار الدفع.', '/bookings');
  return new;
end;
$$;

revoke all on function public.notify_booking_created() from public, anon, authenticated;
create trigger bookings_notify_parties
  after insert on public.bookings
  for each row execute function public.notify_booking_created();

-- Backfill conversations and members if this migration is applied after bookings exist.
insert into public.conversations (booking_id)
select b.id
from public.bookings b
on conflict (booking_id) do nothing;

insert into public.conversation_members (conversation_id, user_id)
select c.id, parties.user_id
from public.conversations c
join public.bookings b on b.id = c.booking_id
cross join lateral (values (b.sender_id), (b.traveler_id)) as parties(user_id)
on conflict (conversation_id, user_id) do nothing;


-- Notify the other booking party when a new private message arrives.
create or replace function public.notify_message_recipient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recipient_id uuid;
begin
  select case
    when b.sender_id = new.sender_id then b.traveler_id
    when b.traveler_id = new.sender_id then b.sender_id
    else null
  end
  into v_recipient_id
  from public.conversations c
  join public.bookings b on b.id = c.booking_id
  where c.id = new.conversation_id;

  if v_recipient_id is not null then
    insert into public.notifications (user_id, notification_type, title, body, target_path)
    values (
      v_recipient_id,
      'new_message',
      'رسالة جديدة في محادثة الحجز',
      'لديك رسالة جديدة من الطرف الآخر.',
      '/messages/' || new.conversation_id::text
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_message_recipient() from public, anon, authenticated;
create trigger messages_notify_other_party
  after insert on public.messages
  for each row execute function public.notify_message_recipient();
