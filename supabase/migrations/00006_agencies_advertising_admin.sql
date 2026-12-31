-- KOSTR Phase 6/7 foundation: agency onboarding, paid advertising,
-- campaign moderation, analytics events, and an administrative audit ledger.
-- Campaigns are never publicly visible until approved, paid, and in their run window.

create type public.agency_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.ad_campaign_status as enum (
  'draft', 'pending_review', 'approved', 'rejected', 'active', 'paused', 'completed', 'cancelled'
);
create type public.ad_payment_status as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded');
create type public.ad_event_type as enum ('impression', 'click');

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid()) and ur.role = 'admin'
  );
$$;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete restrict,
  legal_name text not null check (length(btrim(legal_name)) between 2 and 180),
  display_name text not null check (length(btrim(display_name)) between 2 and 120),
  registration_country text not null check (length(btrim(registration_country)) between 2 and 120),
  registration_number text,
  contact_email text not null,
  contact_phone text,
  website_url text,
  status public.agency_status not null default 'pending',
  review_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.agencies enable row level security;
create policy "Agency owners and admins can read agency records"
  on public.agencies for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_platform_admin());
create policy "Users can submit one pending agency application"
  on public.agencies for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "Agency owners can update their pending application"
  on public.agencies for update to authenticated
  using (owner_id = (select auth.uid()) and status in ('pending', 'rejected'))
  with check (owner_id = (select auth.uid()) and status in ('pending', 'rejected'));
revoke all on public.agencies from anon, authenticated;
grant select on public.agencies to authenticated;
grant insert (owner_id, legal_name, display_name, registration_country, registration_number, contact_email, contact_phone, website_url)
  on public.agencies to authenticated;
grant update (legal_name, display_name, registration_country, registration_number, contact_email, contact_phone, website_url)
  on public.agencies to authenticated;
grant all on public.agencies to service_role;
create trigger agencies_set_updated_at before update on public.agencies
  for each row execute function public.set_updated_at();

create table public.advertising_campaigns (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete restrict,
  title text not null check (length(btrim(title)) between 3 and 120),
  description text not null check (length(btrim(description)) between 10 and 1000),
  destination_url text not null check (destination_url ~ '^https://'),
  creative_path text,
  budget numeric(12,2) not null check (budget > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.ad_campaign_status not null default 'draft',
  payment_status public.ad_payment_status not null default 'unpaid',
  provider_code text,
  provider_payment_reference text,
  paid_at timestamptz,
  impressions bigint not null default 0 check (impressions >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  review_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (clicks <= impressions)
);
create index ad_campaigns_agency_idx on public.advertising_campaigns (agency_id, created_at desc);
create index ad_campaigns_public_idx on public.advertising_campaigns (status, payment_status, starts_at, ends_at);
alter table public.advertising_campaigns enable row level security;
create policy "Campaign owners can read their campaigns"
  on public.advertising_campaigns for select to authenticated
  using (
    exists (select 1 from public.agencies a where a.id = agency_id and a.owner_id = (select auth.uid()))
    or public.is_platform_admin()
  );
create policy "Public can read currently active paid campaigns"
  on public.advertising_campaigns for select
  using (
    status = 'active' and payment_status = 'paid'
    and starts_at <= now() and ends_at > now()
  );
create policy "Approved agency owners can create unpaid draft campaigns"
  on public.advertising_campaigns for insert to authenticated
  with check (
    status = 'draft' and payment_status = 'unpaid'
    and impressions = 0 and clicks = 0
    and exists (
      select 1 from public.agencies a
      where a.id = agency_id and a.owner_id = (select auth.uid()) and a.status = 'approved'
    )
  );
create policy "Agency owners can edit draft or rejected campaigns"
  on public.advertising_campaigns for update to authenticated
  using (
    status in ('draft', 'rejected')
    and exists (select 1 from public.agencies a where a.id = agency_id and a.owner_id = (select auth.uid()))
  )
  with check (
    status in ('draft', 'rejected') and payment_status = 'unpaid'
    and exists (select 1 from public.agencies a where a.id = agency_id and a.owner_id = (select auth.uid()))
  );
revoke all on public.advertising_campaigns from anon, authenticated;
grant select on public.advertising_campaigns to anon, authenticated;
grant insert (agency_id, title, description, destination_url, creative_path, budget, currency_code, starts_at, ends_at)
  on public.advertising_campaigns to authenticated;
grant update (title, description, destination_url, creative_path, budget, currency_code, starts_at, ends_at)
  on public.advertising_campaigns to authenticated;
grant all on public.advertising_campaigns to service_role;
create trigger ad_campaigns_set_updated_at before update on public.advertising_campaigns
  for each row execute function public.set_updated_at();

create table public.ad_campaign_events (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.advertising_campaigns(id) on delete restrict,
  event_type public.ad_event_type not null,
  event_key text not null unique,
  occurred_at timestamptz not null default now()
);
create index ad_campaign_events_campaign_idx on public.ad_campaign_events (campaign_id, occurred_at desc);
alter table public.ad_campaign_events enable row level security;
create policy "Admins can read campaign analytics events"
  on public.ad_campaign_events for select to authenticated
  using (public.is_platform_admin());
revoke all on public.ad_campaign_events from anon, authenticated;
grant select on public.ad_campaign_events to authenticated;
grant all on public.ad_campaign_events to service_role;

create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (length(btrim(action)) between 2 and 120),
  entity_type text not null check (length(btrim(entity_type)) between 2 and 80),
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
alter table public.admin_audit_logs enable row level security;
create policy "Only admins can read audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_platform_admin());
revoke all on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;
grant all on public.admin_audit_logs to service_role;

create or replace function public.submit_ad_campaign(p_campaign_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.advertising_campaigns c
  set status = 'pending_review'
  where c.id = p_campaign_id
    and c.status in ('draft', 'rejected')
    and c.payment_status = 'unpaid'
    and c.starts_at > now()
    and c.ends_at > c.starts_at
    and exists (
      select 1 from public.agencies a
      where a.id = c.agency_id and a.owner_id = auth.uid() and a.status = 'approved'
    );
  if not found then
    raise exception 'Campaign cannot be submitted by this agency' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.submit_ad_campaign(uuid) from public, anon;
grant execute on function public.submit_ad_campaign(uuid) to authenticated;

create or replace function public.review_ad_campaign(
  p_campaign_id uuid,
  p_approve boolean,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  update public.advertising_campaigns
  set status = case when p_approve then 'approved'::public.ad_campaign_status else 'rejected'::public.ad_campaign_status end,
      review_note = left(coalesce(p_note, ''), 1000),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_campaign_id and status = 'pending_review';
  if not found then
    raise exception 'Campaign is not awaiting review' using errcode = '22023';
  end if;
  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), case when p_approve then 'approve' else 'reject' end,
    'advertising_campaign', p_campaign_id::text, jsonb_build_object('note', left(coalesce(p_note, ''), 1000)));
end;
$$;
revoke all on function public.review_ad_campaign(uuid, boolean, text) from public, anon;
grant execute on function public.review_ad_campaign(uuid, boolean, text) to authenticated;

-- Only a trusted payment integration may record an advertising payment as paid.
create or replace function public.confirm_ad_campaign_payment(
  p_campaign_id uuid,
  p_provider_code text,
  p_provider_payment_reference text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if length(btrim(coalesce(p_provider_code, ''))) < 2
     or length(btrim(coalesce(p_provider_payment_reference, ''))) < 4 then
    raise exception 'Verified provider payment reference is required' using errcode = '22023';
  end if;
  update public.advertising_campaigns
  set payment_status = 'paid',
      provider_code = p_provider_code,
      provider_payment_reference = p_provider_payment_reference,
      paid_at = now()
  where id = p_campaign_id
    and status = 'approved'
    and payment_status in ('pending', 'unpaid');
  if not found then
    raise exception 'Campaign is not approved for payment' using errcode = '22023';
  end if;
end;
$$;
revoke all on function public.confirm_ad_campaign_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.confirm_ad_campaign_payment(uuid, text, text) to service_role;

create or replace function public.refresh_ad_campaign_statuses()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.advertising_campaigns
  set status = 'active'
  where status = 'approved' and payment_status = 'paid'
    and starts_at <= now() and ends_at > now();
  get diagnostics v_count = row_count;
  update public.advertising_campaigns
  set status = 'completed'
  where status = 'active' and ends_at <= now();
  return v_count;
end;
$$;
revoke all on function public.refresh_ad_campaign_statuses() from public, anon, authenticated;
grant execute on function public.refresh_ad_campaign_statuses() to service_role;

create or replace function public.record_ad_campaign_event(
  p_campaign_id uuid,
  p_event_type public.ad_event_type,
  p_event_key text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if length(btrim(coalesce(p_event_key, ''))) < 8 then
    raise exception 'Unique event key is required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.advertising_campaigns c
    where c.id = p_campaign_id and c.status = 'active'
      and c.payment_status = 'paid' and c.starts_at <= now() and c.ends_at > now()
  ) then
    raise exception 'Campaign is not currently active' using errcode = '22023';
  end if;
  insert into public.ad_campaign_events (campaign_id, event_type, event_key)
  values (p_campaign_id, p_event_type, p_event_key)
  on conflict (event_key) do nothing;
  if found then
    if p_event_type = 'impression' then
      update public.advertising_campaigns set impressions = impressions + 1 where id = p_campaign_id;
    else
      update public.advertising_campaigns set clicks = clicks + 1 where id = p_campaign_id;
    end if;
  end if;
end;
$$;
revoke all on function public.record_ad_campaign_event(uuid, public.ad_event_type, text) from public, anon, authenticated;
grant execute on function public.record_ad_campaign_event(uuid, public.ad_event_type, text) to service_role;


-- Trusted bootstrap/operations can grant an initial administrator role.
grant all on public.user_roles to service_role;
grant execute on function public.is_platform_admin() to service_role;

create or replace function public.review_agency_application(
  p_agency_id uuid,
  p_approve boolean,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  update public.agencies
  set status = case when p_approve then 'approved'::public.agency_status else 'rejected'::public.agency_status end,
      review_note = left(coalesce(p_note, ''), 1000),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_agency_id and status = 'pending';

  if not found then
    raise exception 'Agency application is not pending review' using errcode = '22023';
  end if;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), case when p_approve then 'approve' else 'reject' end,
    'agency', p_agency_id::text, jsonb_build_object('note', left(coalesce(p_note, ''), 1000)));
end;
$$;
revoke all on function public.review_agency_application(uuid, boolean, text) from public, anon;
grant execute on function public.review_agency_application(uuid, boolean, text) to authenticated;
