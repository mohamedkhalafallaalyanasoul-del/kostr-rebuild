-- KOSTR Phase 5/7 operations: administrator review queues for identity,
-- public reviews, and disputes. Every decision is role-checked and audited.

create policy "Admins can read identity verification submissions"
  on public.user_verifications for select to authenticated
  using (public.is_platform_admin());

create policy "Admins can read booking reviews for moderation"
  on public.reviews for select to authenticated
  using (public.is_platform_admin());

create policy "Admins can read disputes for moderation"
  on public.disputes for select to authenticated
  using (public.is_platform_admin());

create policy "Admins can read dispute evidence metadata"
  on public.dispute_evidence for select to authenticated
  using (public.is_platform_admin());

create policy "Admins can read identity document objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'identity-documents'
    and public.is_platform_admin()
  );

create policy "Admins can read dispute evidence objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'dispute-evidence'
    and public.is_platform_admin()
  );

create or replace function public.review_user_verification(
  p_verification_id uuid,
  p_decision public.verification_status,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.user_verifications%rowtype;
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected', 'requires_resubmission') then
    raise exception 'Invalid verification decision' using errcode = '22023';
  end if;

  select * into v_record
  from public.user_verifications
  where id = p_verification_id
  for update;

  if not found or v_record.status <> 'pending' then
    raise exception 'Verification is not pending review' using errcode = '22023';
  end if;

  update public.user_verifications
  set status = p_decision,
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      review_note = left(coalesce(p_note, ''), 1000)
  where id = v_record.id;

  update public.profiles
  set verification_status = p_decision::text
  where id = v_record.user_id;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'review_' || p_decision::text, 'user_verification',
    p_verification_id::text, jsonb_build_object('user_id', v_record.user_id, 'note', left(coalesce(p_note, ''), 1000)));
end;
$$;
revoke all on function public.review_user_verification(uuid, public.verification_status, text) from public, anon;
grant execute on function public.review_user_verification(uuid, public.verification_status, text) to authenticated;

create or replace function public.moderate_review(
  p_review_id uuid,
  p_publish boolean,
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

  update public.reviews
  set status = case when p_publish then 'published'::public.review_status else 'hidden'::public.review_status end
  where id = p_review_id and status = 'pending';

  if not found then
    raise exception 'Review is not pending moderation' using errcode = '22023';
  end if;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), case when p_publish then 'publish' else 'hide' end,
    'review', p_review_id::text, jsonb_build_object('note', left(coalesce(p_note, ''), 1000)));
end;
$$;
revoke all on function public.moderate_review(uuid, boolean, text) from public, anon;
grant execute on function public.moderate_review(uuid, boolean, text) to authenticated;

create or replace function public.resolve_booking_dispute(
  p_dispute_id uuid,
  p_decision public.dispute_status,
  p_resolution text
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
  if p_decision not in ('under_review', 'resolved', 'rejected')
     or length(btrim(coalesce(p_resolution, ''))) < 5 then
    raise exception 'A valid dispute decision and resolution note are required' using errcode = '22023';
  end if;

  update public.disputes
  set status = p_decision,
      resolution = left(btrim(p_resolution), 5000),
      assigned_admin = auth.uid()
  where id = p_dispute_id and status in ('open', 'under_review');

  if not found then
    raise exception 'Dispute is not open for review' using errcode = '22023';
  end if;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'resolve_' || p_decision::text, 'dispute',
    p_dispute_id::text, jsonb_build_object('resolution', left(btrim(p_resolution), 5000)));
end;
$$;
revoke all on function public.resolve_booking_dispute(uuid, public.dispute_status, text) from public, anon;
grant execute on function public.resolve_booking_dispute(uuid, public.dispute_status, text) to authenticated;
