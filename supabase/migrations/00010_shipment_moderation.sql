-- Require a moderation decision before travelers can discover a newly
-- published shipment. Existing open shipments are grandfathered as approved.
create type public.shipment_moderation_status as enum (
  'pending', 'approved', 'rejected', 'requires_changes'
);

alter table public.shipments
  add column moderation_status public.shipment_moderation_status not null default 'approved',
  add column moderation_note text,
  add column moderated_by uuid references public.profiles(id) on delete set null,
  add column moderated_at timestamptz;

alter table public.shipments alter column moderation_status set default 'pending';

drop policy if exists "Open shipments are readable by authenticated travelers" on public.shipments;
create policy "Approved open shipments are readable by authenticated travelers"
  on public.shipments for select to authenticated
  using (
    status in ('open', 'matching')
    and moderation_status = 'approved'
    and exists (
      select 1 from public.user_roles ur
      where ur.user_id = (select auth.uid()) and ur.role = 'traveler'
    )
  );

create policy "Admins can read shipments awaiting moderation"
  on public.shipments for select to authenticated
  using (public.is_platform_admin());

drop policy if exists "Senders can request a trip for their open shipment" on public.shipment_requests;
create policy "Senders can request a trip for an approved open shipment"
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
        and s.moderation_status = 'approved'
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

create or replace function public.publish_shipment(p_shipment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.shipments
  set status = 'open',
      moderation_status = 'pending',
      moderation_note = null,
      moderated_by = null,
      moderated_at = null
  where id = p_shipment_id
    and sender_id = auth.uid()
    and status = 'draft'
    and weight_kg > 0
    and length(btrim(item_category)) > 0
    and length(btrim(item_description)) > 0;
  if not found then
    raise exception 'Shipment cannot be submitted for moderation or is not owned by the current user' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.publish_shipment(uuid) from public, anon;
grant execute on function public.publish_shipment(uuid) to authenticated;

create or replace function public.review_shipment_moderation(
  p_shipment_id uuid,
  p_decision public.shipment_moderation_status,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender_id uuid;
  v_title text;
  v_body text;
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected', 'requires_changes') then
    raise exception 'Invalid shipment moderation decision' using errcode = '22023';
  end if;

  update public.shipments
  set moderation_status = p_decision,
      moderation_note = left(coalesce(p_note, ''), 1500),
      moderated_by = auth.uid(),
      moderated_at = now(),
      status = case when p_decision = 'approved'
                    then 'open'::public.shipment_status
                    else 'draft'::public.shipment_status end
  where id = p_shipment_id
    and moderation_status = 'pending'
    and status = 'open'
  returning sender_id into v_sender_id;

  if not found then
    raise exception 'Shipment is not awaiting moderation' using errcode = '22023';
  end if;

  v_title := case when p_decision = 'approved'
    then 'تمت الموافقة على الشحنة / Shipment approved'
    else 'تحتاج الشحنة إلى تعديل / Shipment needs changes' end;
  v_body := case when p_decision = 'approved'
    then 'تمت مراجعة الشحنة وأصبحت متاحة للمطابقة. / Your shipment is approved and available for matching.'
    else left(coalesce(p_note, 'يرجى مراجعة بيانات الشحنة.'), 1500) || ' / Please review your shipment details.' end;

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values (v_sender_id, 'shipment_moderation', v_title, v_body, '/shipments');

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'shipment_' || p_decision::text, 'shipment', p_shipment_id::text,
    jsonb_build_object('note', left(coalesce(p_note, ''), 1500)));
end;
$$;
revoke all on function public.review_shipment_moderation(uuid, public.shipment_moderation_status, text) from public, anon;
grant execute on function public.review_shipment_moderation(uuid, public.shipment_moderation_status, text) to authenticated;
