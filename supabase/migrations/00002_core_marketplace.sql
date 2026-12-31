-- KOSTR Phase 2: core marketplace data model
-- No payment provider is assumed. Accepting an offer creates an awaiting_payment
-- booking and reserves capacity atomically; payment confirmation is a later phase.

create type public.trip_status as enum (
  'draft', 'published', 'fully_booked', 'in_progress', 'completed', 'cancelled', 'expired'
);
create type public.shipment_status as enum (
  'draft', 'open', 'matching', 'booked', 'in_transit', 'delivered', 'completed', 'cancelled', 'disputed'
);
create type public.request_status as enum ('pending', 'accepted', 'rejected', 'cancelled');
create type public.offer_status as enum ('pending', 'accepted', 'rejected', 'withdrawn', 'expired');
create type public.booking_status as enum (
  'awaiting_payment', 'confirmed', 'ready_for_handover', 'in_progress',
  'delivered', 'completed', 'cancelled', 'disputed', 'refunded'
);

-- A user may self-select marketplace roles only. Admin/agency roles are granted
-- through a trusted administrative process and cannot be self-assigned.
create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('sender', 'traveler', 'admin', 'agency')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;
create policy "Users can read their own roles"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

create or replace function public.set_my_marketplace_role(p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_role not in ('sender', 'traveler') then
    raise exception 'Only sender and traveler roles may be self-selected' using errcode = '22023';
  end if;
  insert into public.user_roles (user_id, role)
  values (v_user_id, p_role)
  on conflict (user_id, role) do nothing;
end;
$$;
revoke all on function public.set_my_marketplace_role(text) from public, anon;
grant execute on function public.set_my_marketplace_role(text) to authenticated;

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references public.profiles(id) on delete restrict,
  origin_country text not null,
  origin_city text not null,
  destination_country text not null,
  destination_city text not null,
  departure_at timestamptz not null,
  arrival_at timestamptz,
  capacity_kg numeric(9,3) not null check (capacity_kg > 0),
  booked_kg numeric(9,3) not null default 0 check (booked_kg >= 0 and booked_kg <= capacity_kg),
  price_per_kg numeric(12,2) not null check (price_per_kg >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  notes text,
  status public.trip_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (arrival_at is null or arrival_at >= departure_at),
  check (origin_country <> '' and origin_city <> ''),
  check (destination_country <> '' and destination_city <> ''),
  check ((origin_country, origin_city) <> (destination_country, destination_city))
);
create index trips_search_idx on public.trips (status, departure_at, origin_country, destination_country);
create index trips_traveler_idx on public.trips (traveler_id, created_at desc);
alter table public.trips enable row level security;
create policy "Published trips are publicly readable"
  on public.trips for select
  using (status in ('published', 'fully_booked', 'in_progress', 'completed'));
create policy "Travelers can read their own trips"
  on public.trips for select to authenticated
  using ((select auth.uid()) = traveler_id);
create policy "Travelers can create draft trips"
  on public.trips for insert to authenticated
  with check (
    traveler_id = (select auth.uid())
    and status = 'draft'
    and booked_kg = 0
    and exists (
      select 1 from public.user_roles ur
      where ur.user_id = (select auth.uid()) and ur.role = 'traveler'
    )
  );
create policy "Travelers can update their own draft trips"
  on public.trips for update to authenticated
  using (traveler_id = (select auth.uid()) and status = 'draft')
  with check (traveler_id = (select auth.uid()) and status = 'draft');
revoke all on public.trips from anon, authenticated;
grant select on public.trips to anon, authenticated;
grant insert (traveler_id, origin_country, origin_city, destination_country, destination_city,
  departure_at, arrival_at, capacity_kg, price_per_kg, currency_code, notes)
  on public.trips to authenticated;
grant update (origin_country, origin_city, destination_country, destination_city,
  departure_at, arrival_at, capacity_kg, price_per_kg, currency_code, notes)
  on public.trips to authenticated;

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete restrict,
  origin_country text not null,
  origin_city text not null,
  destination_country text not null,
  destination_city text not null,
  requested_handover_at timestamptz,
  weight_kg numeric(9,3) not null check (weight_kg > 0),
  item_category text not null,
  item_description text not null,
  declared_value numeric(12,2) check (declared_value is null or declared_value >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status public.shipment_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (origin_country <> '' and origin_city <> ''),
  check (destination_country <> '' and destination_city <> ''),
  check ((origin_country, origin_city) <> (destination_country, destination_city))
);
create index shipments_search_idx on public.shipments (status, origin_country, destination_country, created_at desc);
create index shipments_sender_idx on public.shipments (sender_id, created_at desc);
alter table public.shipments enable row level security;
create policy "Senders can read their own shipments"
  on public.shipments for select to authenticated
  using ((select auth.uid()) = sender_id);
create policy "Open shipments are readable by authenticated travelers"
  on public.shipments for select to authenticated
  using (
    status in ('open', 'matching')
    and exists (
      select 1 from public.user_roles ur
      where ur.user_id = (select auth.uid()) and ur.role = 'traveler'
    )
  );
create policy "Senders can create draft shipments"
  on public.shipments for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and status = 'draft'
    and exists (
      select 1 from public.user_roles ur
      where ur.user_id = (select auth.uid()) and ur.role = 'sender'
    )
  );
create policy "Senders can update their own draft shipments"
  on public.shipments for update to authenticated
  using (sender_id = (select auth.uid()) and status = 'draft')
  with check (sender_id = (select auth.uid()) and status = 'draft');
revoke all on public.shipments from anon, authenticated;
grant select on public.shipments to authenticated;
grant insert (sender_id, origin_country, origin_city, destination_country, destination_city,
  requested_handover_at, weight_kg, item_category, item_description, declared_value, currency_code)
  on public.shipments to authenticated;
grant update (origin_country, origin_city, destination_country, destination_city,
  requested_handover_at, weight_kg, item_category, item_description, declared_value, currency_code)
  on public.shipments to authenticated;

create table public.shipment_requests (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete restrict,
  trip_id uuid not null references public.trips(id) on delete restrict,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  status public.request_status not null default 'pending',
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shipment_id, trip_id)
);
create index shipment_requests_trip_idx on public.shipment_requests (trip_id, status);
create index shipment_requests_sender_idx on public.shipment_requests (sender_id, created_at desc);
alter table public.shipment_requests enable row level security;
create policy "Request parties can read requests"
  on public.shipment_requests for select to authenticated
  using (
    sender_id = (select auth.uid())
    or exists (
      select 1 from public.trips t
      where t.id = trip_id and t.traveler_id = (select auth.uid())
    )
  );
create policy "Senders can request a trip for their open shipment"
  on public.shipment_requests for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.shipments s
      join public.trips t on t.id = trip_id
      where s.id = shipment_id
        and s.sender_id = (select auth.uid())
        and s.status = 'open'
        and t.status = 'published'
        and t.departure_at > now()
        and t.traveler_id <> (select auth.uid())
        and s.origin_country = t.origin_country
        and s.origin_city = t.origin_city
        and s.destination_country = t.destination_country
        and s.destination_city = t.destination_city
        and s.weight_kg <= (t.capacity_kg - t.booked_kg)
    )
  );
revoke all on public.shipment_requests from anon, authenticated;
grant select on public.shipment_requests to authenticated;
grant insert (shipment_id, trip_id, sender_id, message) on public.shipment_requests to authenticated;

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.shipment_requests(id) on delete restrict,
  traveler_id uuid not null references public.profiles(id) on delete restrict,
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  weight_kg numeric(9,3) not null check (weight_kg > 0),
  message text,
  status public.offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, traveler_id)
);
create index offers_request_idx on public.offers (request_id, status);
alter table public.offers enable row level security;
create policy "Offer parties can read offers"
  on public.offers for select to authenticated
  using (
    traveler_id = (select auth.uid())
    or exists (
      select 1 from public.shipment_requests r
      where r.id = request_id and r.sender_id = (select auth.uid())
    )
  );
create policy "Trip owner can create a pending offer"
  on public.offers for insert to authenticated
  with check (
    traveler_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1
      from public.shipment_requests r
      join public.trips t on t.id = r.trip_id
      join public.shipments s on s.id = r.shipment_id
      where r.id = request_id
        and r.status = 'pending'
        and t.traveler_id = (select auth.uid())
        and t.status = 'published'
        and t.departure_at > now()
        and s.sender_id <> (select auth.uid())
        and s.status in ('open', 'matching')
        and public.offers.weight_kg = s.weight_kg
        and public.offers.currency_code = t.currency_code
    )
  );
revoke all on public.offers from anon, authenticated;
grant select on public.offers to authenticated;
grant insert (request_id, traveler_id, amount, currency_code, weight_kg, message)
  on public.offers to authenticated;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.shipment_requests(id) on delete restrict,
  offer_id uuid not null unique references public.offers(id) on delete restrict,
  shipment_id uuid not null unique references public.shipments(id) on delete restrict,
  trip_id uuid not null references public.trips(id) on delete restrict,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  traveler_id uuid not null references public.profiles(id) on delete restrict,
  weight_kg numeric(9,3) not null check (weight_kg > 0),
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status public.booking_status not null default 'awaiting_payment',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> traveler_id)
);
create index bookings_sender_idx on public.bookings (sender_id, created_at desc);
create index bookings_traveler_idx on public.bookings (traveler_id, created_at desc);
alter table public.bookings enable row level security;
create policy "Booking parties can read bookings"
  on public.bookings for select to authenticated
  using (sender_id = (select auth.uid()) or traveler_id = (select auth.uid()));
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;

create table public.booking_status_history (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  old_status public.booking_status,
  new_status public.booking_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index booking_status_history_booking_idx on public.booking_status_history (booking_id, created_at);
alter table public.booking_status_history enable row level security;
create policy "Booking parties can read booking history"
  on public.booking_status_history for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
    )
  );
revoke all on public.booking_status_history from anon, authenticated;
grant select on public.booking_status_history to authenticated;

-- Updated timestamps for mutable marketplace records.
create trigger trips_set_updated_at before update on public.trips
  for each row execute function public.set_updated_at();
create trigger shipments_set_updated_at before update on public.shipments
  for each row execute function public.set_updated_at();
create trigger shipment_requests_set_updated_at before update on public.shipment_requests
  for each row execute function public.set_updated_at();
create trigger offers_set_updated_at before update on public.offers
  for each row execute function public.set_updated_at();
create trigger bookings_set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create or replace function public.publish_trip(p_trip_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.trips
  set status = 'published'
  where id = p_trip_id
    and traveler_id = auth.uid()
    and status = 'draft'
    and departure_at > now()
    and capacity_kg > 0
    and price_per_kg >= 0;
  if not found then
    raise exception 'Trip cannot be published or is not owned by the current user' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.publish_trip(uuid) from public, anon;
grant execute on function public.publish_trip(uuid) to authenticated;

create or replace function public.publish_shipment(p_shipment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.shipments
  set status = 'open'
  where id = p_shipment_id
    and sender_id = auth.uid()
    and status = 'draft'
    and weight_kg > 0
    and length(btrim(item_category)) > 0
    and length(btrim(item_description)) > 0;
  if not found then
    raise exception 'Shipment cannot be published or is not owned by the current user' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.publish_shipment(uuid) from public, anon;
grant execute on function public.publish_shipment(uuid) to authenticated;

-- Sender accepts one traveler offer. Row locks serialize competing acceptances
-- and the trip capacity check/update happens in the same transaction.
create or replace function public.accept_offer_and_book(p_offer_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_request public.shipment_requests%rowtype;
  v_trip public.trips%rowtype;
  v_shipment public.shipments%rowtype;
  v_shipment_id uuid;
  v_booking_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  -- Serialize acceptance attempts for one shipment before taking row locks.
  select r.shipment_id into v_shipment_id
  from public.offers o
  join public.shipment_requests r on r.id = o.request_id
  where o.id = p_offer_id;

  if not found then
    raise exception 'Offer is not available' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_shipment_id::text, 0)
  );

  select * into v_offer
  from public.offers
  where id = p_offer_id
  for update;

  if not found or v_offer.status <> 'pending' then
    raise exception 'Offer is not available' using errcode = '22023';
  end if;

  select * into v_request
  from public.shipment_requests
  where id = v_offer.request_id
  for update;

  if not found or v_request.sender_id <> auth.uid() or v_request.status <> 'pending' then
    raise exception 'Request cannot be accepted by this user' using errcode = '42501';
  end if;

  select * into v_trip
  from public.trips
  where id = v_request.trip_id
  for update;

  if not found
     or v_trip.traveler_id <> v_offer.traveler_id
     or v_trip.traveler_id = v_request.sender_id
     or v_trip.status <> 'published'
     or v_trip.departure_at <= now() then
    raise exception 'Trip is no longer available' using errcode = '22023';
  end if;

  select * into v_shipment
  from public.shipments
  where id = v_request.shipment_id
  for update;

  if not found or v_shipment.sender_id <> auth.uid()
     or v_shipment.status not in ('open', 'matching')
     or v_offer.weight_kg <> v_shipment.weight_kg
     or v_offer.currency_code <> v_trip.currency_code then
    raise exception 'Shipment or offer details are no longer valid' using errcode = '22023';
  end if;

  if v_offer.weight_kg > (v_trip.capacity_kg - v_trip.booked_kg) then
    raise exception 'Insufficient available trip capacity' using errcode = '22023';
  end if;

  insert into public.bookings (
    request_id, offer_id, shipment_id, trip_id, sender_id, traveler_id,
    weight_kg, amount, currency_code, status
  ) values (
    v_request.id, v_offer.id, v_shipment.id, v_trip.id, auth.uid(), v_offer.traveler_id,
    v_offer.weight_kg, v_offer.amount, v_offer.currency_code, 'awaiting_payment'
  )
  returning id into v_booking_id;

  update public.trips
  set booked_kg = booked_kg + v_offer.weight_kg,
      status = case
        when booked_kg + v_offer.weight_kg >= capacity_kg then 'fully_booked'::public.trip_status
        else status
      end
  where id = v_trip.id;

  update public.offers
  set status = case when id = v_offer.id then 'accepted'::public.offer_status
                    else 'rejected'::public.offer_status end
  where request_id = v_request.id and status = 'pending';

  update public.shipment_requests
  set status = 'accepted'
  where id = v_request.id;

  update public.shipment_requests
  set status = 'rejected'
  where shipment_id = v_shipment.id and id <> v_request.id and status = 'pending';

  update public.offers o
  set status = 'rejected'
  from public.shipment_requests r
  where o.request_id = r.id
    and r.shipment_id = v_shipment.id
    and r.id <> v_request.id
    and o.status = 'pending';

  update public.shipments
  set status = 'booked'
  where id = v_shipment.id;

  insert into public.booking_status_history (
    booking_id, old_status, new_status, changed_by, note
  ) values (
    v_booking_id, null, 'awaiting_payment', auth.uid(),
    'Offer accepted; trip capacity reserved pending payment integration.'
  );

  return v_booking_id;
end;
$$;
revoke all on function public.accept_offer_and_book(uuid) from public, anon;
grant execute on function public.accept_offer_and_book(uuid) to authenticated;
