-- Private evidence files for handover and delivery milestones.
create type public.booking_proof_type as enum ('handover', 'delivery');

create table public.booking_delivery_proofs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  proof_type public.booking_proof_type not null,
  object_path text not null unique,
  file_name text not null check (length(file_name) between 1 and 180),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  note text not null default '' check (length(note) <= 1500),
  created_at timestamptz not null default now()
);
create index booking_delivery_proofs_booking_idx
  on public.booking_delivery_proofs (booking_id, created_at desc);

alter table public.booking_delivery_proofs enable row level security;
create policy "Booking parties and admins can read proof metadata"
  on public.booking_delivery_proofs for select to authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
    )
  );

create policy "Booking parties can attach proof to active bookings"
  on public.booking_delivery_proofs for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
        and (
          (proof_type = 'handover' and b.status in ('confirmed', 'ready_for_handover', 'in_progress'))
          or (proof_type = 'delivery' and b.status in ('in_progress', 'delivered', 'completed'))
        )
    )
    and object_path like booking_id::text || '/%'
  );

revoke all on public.booking_delivery_proofs from public, anon;
grant select, insert on public.booking_delivery_proofs to authenticated;
grant all on public.booking_delivery_proofs to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('delivery-proofs', 'delivery-proofs', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "Booking parties and admins can read private delivery proof objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'delivery-proofs'
    and (
      public.is_platform_admin()
      or exists (
        select 1 from public.bookings b
        where b.id::text = split_part(name, '/', 1)
          and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
      )
    )
  );

create policy "Booking parties can upload private delivery proof objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'delivery-proofs'
    and owner_id = (select auth.uid())::text
    and exists (
      select 1 from public.bookings b
      where b.id::text = split_part(name, '/', 1)
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
        and (
          (split_part(name, '/', 2) <> ''
            and b.status in ('confirmed', 'ready_for_handover', 'in_progress', 'delivered', 'completed'))
        )
    )
  );
