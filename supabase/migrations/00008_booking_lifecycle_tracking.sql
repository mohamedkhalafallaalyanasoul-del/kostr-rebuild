-- KOSTR booking lifecycle: payment timeout release, handover/delivery
-- confirmations, and private shipment tracking history.

-- Cancelled/refunded bookings must not permanently block a shipment from
-- being matched again. Completed and disputed bookings remain exclusive.
alter table public.bookings drop constraint if exists bookings_request_id_key;
alter table public.bookings drop constraint if exists bookings_shipment_id_key;
create unique index bookings_active_request_unique
  on public.bookings (request_id)
  where status not in ('cancelled', 'refunded');
create unique index bookings_active_shipment_unique
  on public.bookings (shipment_id)
  where status not in ('cancelled', 'refunded');

create table public.booking_milestones (
  booking_id uuid primary key references public.bookings(id) on delete restrict,
  sender_handover_at timestamptz,
  traveler_handover_at timestamptz,
  traveler_delivery_at timestamptz,
  sender_received_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_received_at is null or traveler_delivery_at is not null)
);
alter table public.booking_milestones enable row level security;
create policy "Booking parties can read their own milestones"
  on public.booking_milestones for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
revoke all on public.booking_milestones from anon, authenticated;
grant select on public.booking_milestones to authenticated;
grant all on public.booking_milestones to service_role;
create trigger booking_milestones_set_updated_at before update on public.booking_milestones
  for each row execute function public.set_updated_at();

create table public.tracking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  event_type text not null check (event_type in (
    'handover_pending', 'handed_over', 'in_transit', 'arrived',
    'delivered', 'completed', 'issue_reported'
  )),
  country text,
  city text,
  description text not null default '' check (length(description) <= 1500),
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index tracking_events_booking_idx on public.tracking_events (booking_id, created_at desc);
alter table public.tracking_events enable row level security;
create policy "Booking parties can read tracking history"
  on public.tracking_events for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
revoke all on public.tracking_events from anon, authenticated;
grant select on public.tracking_events to authenticated;
grant all on public.tracking_events to service_role;

create or replace function public.confirm_booking_handover(
  p_booking_id uuid,
  p_country text default null,
  p_city text default null,
  p_note text default ''
)
returns public.booking_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_milestone public.booking_milestones%rowtype;
  v_old_status public.booking_status;
  v_new_status public.booking_status;
  v_other_user uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found
     or (v_booking.sender_id <> auth.uid() and v_booking.traveler_id <> auth.uid())
     or v_booking.status not in ('confirmed', 'ready_for_handover') then
    raise exception 'Booking is not ready for handover confirmation' using errcode = '42501';
  end if;

  insert into public.booking_milestones (booking_id)
  values (v_booking.id)
  on conflict (booking_id) do nothing;

  select * into v_milestone
  from public.booking_milestones
  where booking_id = v_booking.id
  for update;

  if auth.uid() = v_booking.sender_id then
    if v_milestone.sender_handover_at is not null then
      raise exception 'Sender handover already confirmed' using errcode = '22023';
    end if;
    update public.booking_milestones
    set sender_handover_at = now()
    where booking_id = v_booking.id;
    v_other_user := v_booking.traveler_id;
  else
    if v_milestone.traveler_handover_at is not null then
      raise exception 'Traveler handover already confirmed' using errcode = '22023';
    end if;
    update public.booking_milestones
    set traveler_handover_at = now()
    where booking_id = v_booking.id;
    v_other_user := v_booking.sender_id;
  end if;

  select * into v_milestone
  from public.booking_milestones
  where booking_id = v_booking.id;

  v_old_status := v_booking.status;
  if v_milestone.sender_handover_at is not null and v_milestone.traveler_handover_at is not null then
    v_new_status := 'in_progress';
    update public.shipments set status = 'in_transit' where id = v_booking.shipment_id;
    insert into public.tracking_events (booking_id, event_type, country, city, description, recorded_by)
    values (v_booking.id, 'handed_over', nullif(left(coalesce(p_country, ''), 120), ''),
      nullif(left(coalesce(p_city, ''), 120), ''),
      left(coalesce(p_note, ''), 1500), auth.uid());
  else
    v_new_status := 'ready_for_handover';
    insert into public.tracking_events (booking_id, event_type, country, city, description, recorded_by)
    values (v_booking.id, 'handover_pending', nullif(left(coalesce(p_country, ''), 120), ''),
      nullif(left(coalesce(p_city, ''), 120), ''),
      left(coalesce(p_note, ''), 1500), auth.uid());
  end if;

  if v_old_status <> v_new_status then
    update public.bookings set status = v_new_status where id = v_booking.id;
    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by, note)
    values (v_booking.id, v_old_status, v_new_status, auth.uid(), 'Handover milestone confirmed.');
  end if;

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values (v_other_user, 'handover_confirmation', 'تأكيد استلام وتسليم الشحنة',
    'تم تسجيل تأكيد جديد لمرحلة تسليم الشحنة للمسافر.', '/bookings');

  return v_new_status;
end;
$$;
revoke all on function public.confirm_booking_handover(uuid, text, text, text) from public, anon;
grant execute on function public.confirm_booking_handover(uuid, text, text, text) to authenticated;

create or replace function public.confirm_booking_delivery(
  p_booking_id uuid,
  p_country text default null,
  p_city text default null,
  p_note text default ''
)
returns public.booking_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_milestone public.booking_milestones%rowtype;
  v_old_status public.booking_status;
  v_new_status public.booking_status;
  v_other_user uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found
     or (v_booking.sender_id <> auth.uid() and v_booking.traveler_id <> auth.uid())
     or v_booking.status not in ('in_progress', 'delivered') then
    raise exception 'Booking is not ready for delivery confirmation' using errcode = '42501';
  end if;

  insert into public.booking_milestones (booking_id)
  values (v_booking.id)
  on conflict (booking_id) do nothing;

  select * into v_milestone
  from public.booking_milestones
  where booking_id = v_booking.id
  for update;

  if auth.uid() = v_booking.traveler_id then
    if v_milestone.traveler_delivery_at is not null then
      raise exception 'Traveler delivery already confirmed' using errcode = '22023';
    end if;
    update public.booking_milestones
    set traveler_delivery_at = now()
    where booking_id = v_booking.id;
    v_other_user := v_booking.sender_id;
  else
    if v_milestone.traveler_delivery_at is null then
      raise exception 'Traveler must confirm delivery before sender receipt' using errcode = '22023';
    end if;
    if v_milestone.sender_received_at is not null then
      raise exception 'Sender receipt already confirmed' using errcode = '22023';
    end if;
    update public.booking_milestones
    set sender_received_at = now()
    where booking_id = v_booking.id;
    v_other_user := v_booking.traveler_id;
  end if;

  select * into v_milestone
  from public.booking_milestones
  where booking_id = v_booking.id;

  v_old_status := v_booking.status;
  if v_milestone.sender_received_at is not null then
    v_new_status := 'completed';
    update public.shipments set status = 'completed' where id = v_booking.shipment_id;
    insert into public.tracking_events (booking_id, event_type, country, city, description, recorded_by)
    values (v_booking.id, 'completed', nullif(left(coalesce(p_country, ''), 120), ''),
      nullif(left(coalesce(p_city, ''), 120), ''),
      left(coalesce(p_note, ''), 1500), auth.uid());
  else
    v_new_status := 'delivered';
    update public.shipments set status = 'delivered' where id = v_booking.shipment_id;
    insert into public.tracking_events (booking_id, event_type, country, city, description, recorded_by)
    values (v_booking.id, 'delivered', nullif(left(coalesce(p_country, ''), 120), ''),
      nullif(left(coalesce(p_city, ''), 120), ''),
      left(coalesce(p_note, ''), 1500), auth.uid());
  end if;

  if v_old_status <> v_new_status then
    update public.bookings set status = v_new_status where id = v_booking.id;
    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by, note)
    values (v_booking.id, v_old_status, v_new_status, auth.uid(), 'Delivery milestone confirmed.');
  end if;

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values (v_other_user, 'delivery_confirmation', 'تأكيد تسليم الشحنة',
    'تم تسجيل تأكيد جديد لمرحلة تسليم الشحنة.', '/bookings');

  return v_new_status;
end;
$$;
revoke all on function public.confirm_booking_delivery(uuid, text, text, text) from public, anon;
grant execute on function public.confirm_booking_delivery(uuid, text, text, text) to authenticated;

-- Release capacity and reopen the shipment/request after a configurable unpaid
-- booking timeout. This must be called by a trusted scheduled server process.
create or replace function public.expire_unpaid_bookings(p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_trip public.trips%rowtype;
  v_timeout_minutes integer;
  v_booking_id uuid;
  v_expired integer := 0;
begin
  select coalesce((setting_value #>> '{}')::integer, 60)
  into v_timeout_minutes
  from public.platform_settings
  where setting_key = 'booking_payment_timeout_minutes';

  v_timeout_minutes := greatest(5, least(coalesce(v_timeout_minutes, 60), 10080));

  -- Acquire the same per-booking advisory lock used by payment creation and
  -- provider callbacks before locking either row, preventing lock-order deadlocks.
  for v_booking_id in
    select b.id
    from public.bookings b
    where b.status = 'awaiting_payment'
      and b.created_at <= now() - pg_catalog.make_interval(mins => v_timeout_minutes)
    order by b.created_at
    limit greatest(1, least(coalesce(p_limit, 100), 500))
  loop
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_booking_id::text, 0)
    );

    select * into v_booking
    from public.bookings
    where id = v_booking_id
    for update;

    if not found or v_booking.status <> 'awaiting_payment'
       or v_booking.created_at > now() - pg_catalog.make_interval(mins => v_timeout_minutes)
       or exists (
         select 1 from public.payment_intents pi
         where pi.booking_id = v_booking_id and pi.status = 'succeeded'
       ) then
      continue;
    end if;

    select * into v_trip
    from public.trips
    where id = v_booking.trip_id
    for update;

    if found then
      update public.trips
      set booked_kg = greatest(0, booked_kg - v_booking.weight_kg),
          status = case when status = 'fully_booked' then 'published'::public.trip_status else status end
      where id = v_trip.id;
    end if;

    update public.bookings set status = 'cancelled' where id = v_booking.id;
    update public.shipments set status = 'open' where id = v_booking.shipment_id;
    update public.shipment_requests
    set status = 'pending'
    where shipment_id = v_booking.shipment_id and status in ('accepted', 'rejected');
    update public.offers o
    set status = case when o.id = v_booking.offer_id then 'expired'::public.offer_status
                      when o.status = 'rejected' then 'pending'::public.offer_status
                      else o.status end
    from public.shipment_requests r
    where o.request_id = r.id and r.shipment_id = v_booking.shipment_id
      and o.status in ('accepted', 'rejected', 'pending');

    update public.payment_intents
    set status = 'cancelled'
    where booking_id = v_booking.id and status = 'pending';

    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by, note)
    values (v_booking.id, 'awaiting_payment', 'cancelled', null,
      'Booking expired because payment was not confirmed within the configured time.');

    insert into public.notifications (user_id, notification_type, title, body, target_path)
    values
      (v_booking.sender_id, 'booking_expired', 'انتهت مهلة الحجز', 'لم يتم تأكيد الدفع خلال المهلة المحددة وأُعيدت الشحنة إلى السوق.', '/bookings'),
      (v_booking.traveler_id, 'booking_expired', 'انتهت مهلة الحجز', 'لم يتم تأكيد الدفع خلال المهلة المحددة وأُعيدت سعة الرحلة.', '/bookings');

    v_expired := v_expired + 1;
  end loop;

  return v_expired;
end;
$$;
revoke all on function public.expire_unpaid_bookings(integer) from public, anon, authenticated;
grant execute on function public.expire_unpaid_bookings(integer) to service_role;

insert into public.platform_settings (setting_key, setting_value)
values ('booking_payment_timeout_minutes', '60'::jsonb)
on conflict (setting_key) do nothing;
