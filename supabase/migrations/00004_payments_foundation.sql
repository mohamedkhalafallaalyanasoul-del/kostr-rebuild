-- KOSTR Phase 4 foundation: provider-neutral payment ledger.
-- No gateway is configured by this migration. A trusted server/webhook must call
-- the service-role-only functions after authenticating a provider event.

create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'cancelled', 'partially_refunded', 'refunded');
create type public.payout_status as enum ('pending', 'processing', 'paid', 'failed', 'cancelled');
create type public.refund_status as enum ('pending', 'succeeded', 'failed', 'cancelled');

create table public.platform_settings (
  setting_key text primary key check (length(btrim(setting_key)) between 1 and 120),
  setting_value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from anon, authenticated;
grant all on public.platform_settings to service_role;

-- The 5% rate is a provisional default only; it must be approved/configured
-- before real transactions and remains adjustable by trusted administration.
insert into public.platform_settings (setting_key, setting_value)
values ('platform_commission_rate', '0.05'::jsonb)
on conflict (setting_key) do nothing;

create table public.payment_intents (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  provider_code text not null check (length(btrim(provider_code)) between 2 and 80),
  provider_intent_id text,
  idempotency_key text not null unique,
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status public.payment_status not null default 'pending',
  checkout_url text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_code, provider_intent_id)
);
create index payment_intents_booking_idx on public.payment_intents (booking_id, created_at desc);
alter table public.payment_intents enable row level security;
create policy "Booking parties can read payment intent summaries"
  on public.payment_intents for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
revoke all on public.payment_intents from anon, authenticated;
grant select on public.payment_intents to authenticated;
grant all on public.payment_intents to service_role;
create trigger payment_intents_set_updated_at before update on public.payment_intents
  for each row execute function public.set_updated_at();

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider_code text not null,
  provider_event_id text not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processed', 'ignored', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider_code, provider_event_id)
);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon, authenticated;
grant all on public.payment_events to service_role;

create table public.platform_commissions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  gross_amount numeric(12,2) not null check (gross_amount >= 0),
  commission_rate numeric(7,6) not null check (commission_rate between 0 and 1),
  commission_amount numeric(12,2) not null check (commission_amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'pending'
    check (status in ('pending', 'payable', 'paid', 'reversed')),
  created_at timestamptz not null default now()
);
alter table public.platform_commissions enable row level security;
revoke all on public.platform_commissions from anon, authenticated;
grant all on public.platform_commissions to service_role;

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  traveler_id uuid not null references public.profiles(id) on delete restrict,
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status public.payout_status not null default 'pending',
  provider_code text,
  provider_payout_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_code, provider_payout_id)
);
create index payouts_traveler_idx on public.payouts (traveler_id, created_at desc);
alter table public.payouts enable row level security;
create policy "Travelers can read their own payout summaries"
  on public.payouts for select to authenticated
  using (traveler_id = (select auth.uid()));
revoke all on public.payouts from anon, authenticated;
grant select on public.payouts to authenticated;
grant all on public.payouts to service_role;
create trigger payouts_set_updated_at before update on public.payouts
  for each row execute function public.set_updated_at();

create table public.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  payment_intent_id uuid not null references public.payment_intents(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  reason text not null check (length(btrim(reason)) between 1 and 1000),
  status public.refund_status not null default 'pending',
  provider_refund_id text,
  created_at timestamptz not null default now(),
  unique (provider_refund_id)
);
alter table public.payment_refunds enable row level security;
create policy "Booking parties can read refund summaries"
  on public.payment_refunds for select to authenticated
  using (exists (
    select 1
    from public.payment_intents pi
    join public.bookings b on b.id = pi.booking_id
    where pi.id = payment_intent_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
revoke all on public.payment_refunds from anon, authenticated;
grant select on public.payment_refunds to authenticated;
grant all on public.payment_refunds to service_role;

-- Create an idempotent payment intent for a valid awaiting-payment booking.
create or replace function public.create_payment_intent_record(
  p_booking_id uuid,
  p_provider_code text,
  p_provider_intent_id text,
  p_idempotency_key text,
  p_checkout_url text default null,
  p_expires_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_existing public.payment_intents%rowtype;
  v_id uuid;
  v_timeout_minutes integer;
begin
  -- Shared per-booking lock serializes payment creation, confirmation, and expiry.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_booking_id::text, 0)
  );

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found or v_booking.status <> 'awaiting_payment' then
    raise exception 'Booking is not awaiting payment' using errcode = '22023';
  end if;

  select coalesce((setting_value #>> '{}')::integer, 60)
  into v_timeout_minutes
  from public.platform_settings
  where setting_key = 'booking_payment_timeout_minutes';
  v_timeout_minutes := greatest(5, least(coalesce(v_timeout_minutes, 60), 10080));
  if v_booking.created_at <= now() - pg_catalog.make_interval(mins => v_timeout_minutes) then
    raise exception 'Booking payment window has expired' using errcode = '22023';
  end if;

  if length(btrim(coalesce(p_provider_code, ''))) < 2
     or length(btrim(coalesce(p_provider_intent_id, ''))) = 0
     or length(btrim(coalesce(p_idempotency_key, ''))) < 8
     or (p_expires_at is not null and p_expires_at <= now()) then
    raise exception 'Provider and idempotency key are required' using errcode = '22023';
  end if;

  insert into public.payment_intents (
    booking_id, provider_code, provider_intent_id, idempotency_key,
    amount, currency_code, checkout_url, expires_at
  ) values (
    v_booking.id, p_provider_code, p_provider_intent_id, p_idempotency_key,
    v_booking.amount, v_booking.currency_code, p_checkout_url, p_expires_at
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select * into v_existing
    from public.payment_intents
    where idempotency_key = p_idempotency_key;

    if not found
       or v_existing.booking_id <> v_booking.id
       or v_existing.provider_code <> p_provider_code then
      raise exception 'Idempotency key was already used for a different payment' using errcode = '22023';
    end if;
    v_id := v_existing.id;
  end if;
  return v_id;
end;
$$;
revoke all on function public.create_payment_intent_record(uuid, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.create_payment_intent_record(uuid, text, text, text, text, timestamptz) to service_role;

-- Confirm payment only from a trusted provider webhook/server process.
create or replace function public.confirm_payment_intent(
  p_payment_intent_id uuid,
  p_provider_event_id text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payment_intents%rowtype;
  v_booking public.bookings%rowtype;
  v_rate numeric;
  v_commission numeric;
  v_booking_id uuid;
begin
  select booking_id into v_booking_id
  from public.payment_intents
  where id = p_payment_intent_id;

  if not found then
    raise exception 'Payment intent not found' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_booking_id::text, 0)
  );

  select * into v_payment
  from public.payment_intents
  where id = p_payment_intent_id
  for update;

  if not found then
    raise exception 'Payment intent not found' using errcode = '22023';
  end if;

  insert into public.payment_events (
    provider_code, provider_event_id, event_type, payload, processing_status, processed_at
  ) values (
    v_payment.provider_code, p_provider_event_id, 'payment_succeeded',
    jsonb_build_object('payment_intent_id', p_payment_intent_id),
    'processed', now()
  )
  on conflict (provider_code, provider_event_id) do nothing;

  if length(btrim(coalesce(p_provider_event_id, ''))) = 0 then
    raise exception 'Provider event id is required' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.payment_events pe
    where pe.provider_code = v_payment.provider_code
      and pe.provider_event_id = p_provider_event_id
      and pe.payload ->> 'payment_intent_id' <> p_payment_intent_id::text
  ) then
    raise exception 'Provider event id was already used for another payment intent' using errcode = '22023';
  end if;

  if v_payment.status = 'succeeded' then
    return v_payment.booking_id;
  end if;
  if v_payment.status <> 'pending' then
    raise exception 'Payment intent is not pending' using errcode = '22023';
  end if;

  select * into v_booking
  from public.bookings
  where id = v_payment.booking_id
  for update;

  if not found or v_booking.status <> 'awaiting_payment' then
    raise exception 'Booking is not awaiting payment' using errcode = '22023';
  end if;

  select (setting_value #>> '{}')::numeric
  into v_rate
  from public.platform_settings
  where setting_key = 'platform_commission_rate';

  if v_rate is null or v_rate < 0 or v_rate > 1 then
    raise exception 'Platform commission rate is not configured correctly' using errcode = '22023';
  end if;

  v_commission := round(v_booking.amount * v_rate, 2);

  update public.payment_intents
  set status = 'succeeded'
  where id = v_payment.id;

  update public.bookings
  set status = 'confirmed'
  where id = v_booking.id;

  insert into public.platform_commissions (
    booking_id, gross_amount, commission_rate, commission_amount, currency_code
  ) values (
    v_booking.id, v_booking.amount, v_rate, v_commission, v_booking.currency_code
  )
  on conflict (booking_id) do nothing;

  insert into public.booking_status_history (
    booking_id, old_status, new_status, changed_by, note
  ) values (
    v_booking.id, 'awaiting_payment', 'confirmed', null,
    'Payment confirmation recorded by trusted provider integration.'
  );

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values
    (v_booking.sender_id, 'payment_confirmed', 'تم تأكيد الدفع', 'تم تأكيد الدفع للحجز.', '/bookings'),
    (v_booking.traveler_id, 'payment_confirmed', 'تم تأكيد الدفع', 'تم تأكيد الدفع للحجز.', '/bookings');

  return v_booking.id;
end;
$$;
revoke all on function public.confirm_payment_intent(uuid, text) from public, anon, authenticated;
grant execute on function public.confirm_payment_intent(uuid, text) to service_role;


-- Record a provider-declared failure without pretending the booking was paid.
create or replace function public.fail_payment_intent(
  p_payment_intent_id uuid,
  p_provider_event_id text,
  p_failure_reason text default 'Payment was not completed'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payment_intents%rowtype;
  v_booking public.bookings%rowtype;
  v_booking_id uuid;
begin
  select booking_id into v_booking_id
  from public.payment_intents
  where id = p_payment_intent_id;

  if not found then
    raise exception 'Payment intent not found' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_booking_id::text, 0)
  );

  select * into v_payment
  from public.payment_intents
  where id = p_payment_intent_id
  for update;

  if not found then
    raise exception 'Payment intent not found' using errcode = '22023';
  end if;

  if length(btrim(coalesce(p_provider_event_id, ''))) = 0 then
    raise exception 'Provider event id is required' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.payment_events pe
    where pe.provider_code = v_payment.provider_code
      and pe.provider_event_id = p_provider_event_id
      and pe.payload ->> 'payment_intent_id' <> p_payment_intent_id::text
  ) then
    raise exception 'Provider event id was already used for another payment intent' using errcode = '22023';
  end if;

  insert into public.payment_events (
    provider_code, provider_event_id, event_type, payload, processing_status, processed_at
  ) values (
    v_payment.provider_code, p_provider_event_id, 'payment_failed',
    jsonb_build_object('payment_intent_id', p_payment_intent_id, 'reason', left(coalesce(p_failure_reason, ''), 1000)),
    'processed', now()
  )
  on conflict (provider_code, provider_event_id) do nothing;

  if v_payment.status = 'failed' then
    return v_payment.booking_id;
  end if;
  if v_payment.status <> 'pending' then
    raise exception 'Payment intent is not pending' using errcode = '22023';
  end if;

  update public.payment_intents
  set status = 'failed'
  where id = v_payment.id;

  select * into v_booking
  from public.bookings
  where id = v_payment.booking_id;

  if found then
    insert into public.notifications (user_id, notification_type, title, body, target_path)
    values
      (v_booking.sender_id, 'payment_failed', 'لم يكتمل الدفع', 'لم يتم تأكيد الدفع. يمكنك مراجعة الحجز والمحاولة مجددًا إذا كان متاحًا.', '/bookings'),
      (v_booking.traveler_id, 'payment_failed', 'لم يكتمل الدفع', 'لم يتم تأكيد الدفع للحجز.', '/bookings');
  end if;

  return v_payment.booking_id;
end;
$$;
revoke all on function public.fail_payment_intent(uuid, text, text) from public, anon, authenticated;
grant execute on function public.fail_payment_intent(uuid, text, text) to service_role;


-- Create a refund record only for a successfully paid intent and within the
-- remaining refundable amount. Actual provider refund execution is external.
create or replace function public.create_payment_refund_record(
  p_payment_intent_id uuid,
  p_amount numeric,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payment_intents%rowtype;
  v_already_reserved numeric;
  v_refund_id uuid;
begin
  select * into v_payment
  from public.payment_intents
  where id = p_payment_intent_id
  for update;

  if not found or v_payment.status not in ('succeeded', 'partially_refunded') then
    raise exception 'Payment is not refundable' using errcode = '22023';
  end if;
  if p_amount is null or p_amount <= 0 or length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Refund amount and reason are required' using errcode = '22023';
  end if;

  select coalesce(sum(amount), 0) into v_already_reserved
  from public.payment_refunds
  where payment_intent_id = v_payment.id and status in ('pending', 'succeeded');

  if v_already_reserved + p_amount > v_payment.amount then
    raise exception 'Refund amount exceeds remaining refundable balance' using errcode = '22023';
  end if;

  insert into public.payment_refunds (
    payment_intent_id, amount, currency_code, reason
  ) values (
    v_payment.id, p_amount, v_payment.currency_code, left(btrim(p_reason), 1000)
  )
  returning id into v_refund_id;

  return v_refund_id;
end;
$$;
revoke all on function public.create_payment_refund_record(uuid, numeric, text) from public, anon, authenticated;
grant execute on function public.create_payment_refund_record(uuid, numeric, text) to service_role;

-- Call only after the payment provider confirms that the refund succeeded.
create or replace function public.confirm_payment_refund(
  p_refund_id uuid,
  p_provider_refund_id text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_refund public.payment_refunds%rowtype;
  v_payment public.payment_intents%rowtype;
  v_booking public.bookings%rowtype;
  v_refunded_total numeric;
  v_old_status public.booking_status;
begin
  select * into v_refund
  from public.payment_refunds
  where id = p_refund_id
  for update;

  if not found then
    raise exception 'Refund record not found' using errcode = '22023';
  end if;
  if v_refund.status = 'succeeded' then
    return (select booking_id from public.payment_intents where id = v_refund.payment_intent_id);
  end if;
  if v_refund.status <> 'pending' or length(btrim(coalesce(p_provider_refund_id, ''))) = 0 then
    raise exception 'Refund is not pending or provider reference is missing' using errcode = '22023';
  end if;

  select * into v_payment
  from public.payment_intents
  where id = v_refund.payment_intent_id
  for update;

  select * into v_booking
  from public.bookings
  where id = v_payment.booking_id
  for update;

  update public.payment_refunds
  set status = 'succeeded', provider_refund_id = p_provider_refund_id
  where id = v_refund.id;

  select coalesce(sum(amount), 0) into v_refunded_total
  from public.payment_refunds
  where payment_intent_id = v_payment.id and status = 'succeeded';

  if v_refunded_total >= v_payment.amount then
    update public.payment_intents set status = 'refunded' where id = v_payment.id;
    v_old_status := v_booking.status;
    update public.bookings set status = 'refunded' where id = v_booking.id;
    insert into public.booking_status_history (
      booking_id, old_status, new_status, changed_by, note
    ) values (
      v_booking.id, v_old_status, 'refunded', null,
      'Full refund confirmed by trusted payment provider integration.'
    );
  else
    update public.payment_intents set status = 'partially_refunded' where id = v_payment.id;
  end if;

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values
    (v_booking.sender_id, 'refund_confirmed', 'تم تأكيد الاسترداد', 'تم تأكيد استرداد مبلغ من عملية الدفع.', '/bookings'),
    (v_booking.traveler_id, 'refund_confirmed', 'تم تأكيد الاسترداد', 'تم تأكيد استرداد مبلغ من عملية الدفع.', '/bookings');

  return v_booking.id;
end;
$$;
revoke all on function public.confirm_payment_refund(uuid, text) from public, anon, authenticated;
grant execute on function public.confirm_payment_refund(uuid, text) to service_role;
