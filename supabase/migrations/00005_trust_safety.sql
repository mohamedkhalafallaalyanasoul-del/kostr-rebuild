-- KOSTR Phase 5 foundation: verification, prohibited-item catalogue,
-- reviews, disputes, and private evidence storage.

create type public.verification_status as enum ('pending', 'approved', 'rejected', 'requires_resubmission');
create type public.review_status as enum ('pending', 'published', 'hidden');
create type public.dispute_status as enum ('open', 'under_review', 'resolved', 'rejected');
create type public.dispute_severity as enum ('low', 'medium', 'high', 'critical');

create table public.user_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (length(btrim(document_type)) between 2 and 80),
  document_path text not null,
  status public.verification_status not null default 'pending',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  check (document_path like user_id::text || '/%')
);
create index user_verifications_user_idx on public.user_verifications (user_id, submitted_at desc);
alter table public.user_verifications enable row level security;
create policy "Users can read their own verification submissions"
  on public.user_verifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users can submit their own pending verification"
  on public.user_verifications for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_at is null
    and reviewed_by is null
    and document_path like (select auth.uid())::text || '/%'
  );
revoke all on public.user_verifications from anon, authenticated;
grant select on public.user_verifications to authenticated;
grant insert (user_id, document_type, document_path) on public.user_verifications to authenticated;
grant all on public.user_verifications to service_role;

create table public.prohibited_item_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]{2,80}$'),
  name_ar text not null,
  name_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  severity public.dispute_severity not null default 'high',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.prohibited_item_categories enable row level security;
create policy "Active prohibited item categories are publicly readable"
  on public.prohibited_item_categories for select
  using (is_active);
revoke all on public.prohibited_item_categories from anon, authenticated;
grant select on public.prohibited_item_categories to anon, authenticated;
grant all on public.prohibited_item_categories to service_role;

insert into public.prohibited_item_categories
  (code, name_ar, name_en, description_ar, description_en, severity)
values
  ('weapons_ammunition', 'الأسلحة والذخائر', 'Weapons and ammunition', 'الأسلحة والذخائر والأجزاء المحظورة.', 'Weapons, ammunition, and prohibited components.', 'critical'),
  ('explosives', 'المتفجرات', 'Explosives', 'المتفجرات والمواد المخصصة لصنعها.', 'Explosives and materials intended to make them.', 'critical'),
  ('controlled_drugs', 'المخدرات والمواد الخاضعة للرقابة', 'Controlled drugs', 'المواد غير القانونية أو الخاضعة للرقابة دون التصاريح المطلوبة.', 'Illegal or controlled substances without required authorization.', 'critical'),
  ('hazardous_chemicals', 'المواد الكيميائية الخطرة', 'Hazardous chemicals', 'السموم والمواد الكيميائية الخطرة أو المسببة للتآكل.', 'Toxic, hazardous, or corrosive chemicals.', 'critical'),
  ('radioactive_biological', 'المواد المشعة والبيولوجية الخطرة', 'Radioactive and biohazard materials', 'المواد المشعة أو البيولوجية الخطرة.', 'Radioactive or biological hazard materials.', 'critical'),
  ('stolen_counterfeit', 'المسروقات والسلع المقلدة', 'Stolen or counterfeit goods', 'الممتلكات المسروقة والسلع المقلدة.', 'Stolen property and counterfeit goods.', 'high'),
  ('unknown_contents', 'الطرود مجهولة المحتوى', 'Unknown parcel contents', 'أي طرد لا يعرف المسافر محتوياته أو لا يستطيع فحصها.', 'Any parcel whose contents the traveler does not know or cannot inspect.', 'high')
on conflict (code) do nothing;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  reviewee_id uuid not null references public.profiles(id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (length(comment) <= 2000),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (booking_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);
create index reviews_reviewee_idx on public.reviews (reviewee_id, created_at desc);
alter table public.reviews enable row level security;
create policy "Booking parties can read their booking reviews"
  on public.reviews for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
create policy "Completed booking parties can submit one review"
  on public.reviews for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and b.status = 'completed'
        and (
          (b.sender_id = (select auth.uid()) and reviewee_id = b.traveler_id)
          or (b.traveler_id = (select auth.uid()) and reviewee_id = b.sender_id)
        )
    )
  );
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to authenticated;
grant insert (booking_id, reviewer_id, reviewee_id, rating, comment) on public.reviews to authenticated;
grant all on public.reviews to service_role;

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  opened_by uuid not null references public.profiles(id) on delete restrict,
  category text not null check (length(btrim(category)) between 2 and 80),
  description text not null check (length(btrim(description)) between 10 and 5000),
  status public.dispute_status not null default 'open',
  assigned_admin uuid references public.profiles(id) on delete set null,
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index disputes_booking_idx on public.disputes (booking_id, created_at desc);
alter table public.disputes enable row level security;
create policy "Booking parties can read their disputes"
  on public.disputes for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
revoke all on public.disputes from anon, authenticated;
grant select on public.disputes to authenticated;
grant all on public.disputes to service_role;
create trigger disputes_set_updated_at before update on public.disputes
  for each row execute function public.set_updated_at();

create table public.dispute_evidence (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  storage_path text not null,
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  check (storage_path like uploaded_by::text || '/%')
);
create index dispute_evidence_dispute_idx on public.dispute_evidence (dispute_id, created_at);
alter table public.dispute_evidence enable row level security;
create policy "Dispute parties can read evidence metadata"
  on public.dispute_evidence for select to authenticated
  using (exists (
    select 1
    from public.disputes d
    join public.bookings b on b.id = d.booking_id
    where d.id = dispute_id
      and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
  ));
create policy "Dispute parties can attach their own evidence"
  on public.dispute_evidence for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and storage_path like (select auth.uid())::text || '/%'
    and exists (
      select 1
      from public.disputes d
      join public.bookings b on b.id = d.booking_id
      where d.id = dispute_id
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
    )
  );
revoke all on public.dispute_evidence from anon, authenticated;
grant select on public.dispute_evidence to authenticated;
grant insert (dispute_id, uploaded_by, storage_path, note) on public.dispute_evidence to authenticated;
grant all on public.dispute_evidence to service_role;
-- Private storage buckets. Users can only upload/read objects under their own
-- UUID folder; server-side moderation uses the service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('identity-documents', 'identity-documents', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf']),
  ('dispute-evidence', 'dispute-evidence', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

create policy "Users can upload their own identity documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users can read their own identity documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users can upload their own dispute evidence"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dispute-evidence'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.disputes d
      join public.bookings b on b.id = d.booking_id
      where d.id::text = (storage.foldername(name))[2]
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
    )
  );
create policy "Dispute parties can read dispute evidence objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'dispute-evidence'
    and exists (
      select 1
      from public.dispute_evidence de
      join public.disputes d on d.id = de.dispute_id
      join public.bookings b on b.id = d.booking_id
      where de.storage_path = name
        and (b.sender_id = (select auth.uid()) or b.traveler_id = (select auth.uid()))
    )
  );

-- Open a dispute through a controlled function and atomically mark the booking disputed.
create or replace function public.open_booking_dispute(
  p_booking_id uuid,
  p_category text,
  p_description text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_dispute_id uuid;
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
     or v_booking.status not in ('confirmed', 'ready_for_handover', 'in_progress', 'delivered') then
    raise exception 'Booking cannot be disputed by this user in its current state' using errcode = '42501';
  end if;

  if length(btrim(coalesce(p_category, ''))) < 2
     or length(btrim(coalesce(p_description, ''))) < 10 then
    raise exception 'Dispute category and description are required' using errcode = '22023';
  end if;

  insert into public.disputes (booking_id, opened_by, category, description)
  values (v_booking.id, auth.uid(), left(btrim(p_category), 80), left(btrim(p_description), 5000))
  returning id into v_dispute_id;

  update public.bookings set status = 'disputed' where id = v_booking.id;
  insert into public.booking_status_history (
    booking_id, old_status, new_status, changed_by, note
  ) values (
    v_booking.id, v_booking.status, 'disputed', auth.uid(), 'Dispute opened by a booking party.'
  );

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values
    (case when auth.uid() = v_booking.sender_id then v_booking.traveler_id else v_booking.sender_id end,
     'dispute_opened', 'تم فتح نزاع على الحجز', 'تم فتح نزاع متعلق بأحد الحجوزات.', '/disputes');

  return v_dispute_id;
end;
$$;
revoke all on function public.open_booking_dispute(uuid, text, text) from public, anon;
grant execute on function public.open_booking_dispute(uuid, text, text) to authenticated;
