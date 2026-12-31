-- Allow a traveler to withdraw only their own pending offer while the
-- associated sender request is still open. The sender can then receive
-- another offer without changing the request or shipment state.
create or replace function public.withdraw_pending_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_request public.shipment_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_offer
  from public.offers
  where id = p_offer_id
  for update;

  if not found or v_offer.traveler_id <> auth.uid() then
    raise exception 'Offer not found or access denied' using errcode = '42501';
  end if;

  if v_offer.status <> 'pending' then
    raise exception 'Only pending offers can be withdrawn' using errcode = '22023';
  end if;

  select * into v_request
  from public.shipment_requests
  where id = v_offer.request_id
  for update;

  if not found or v_request.status <> 'pending' then
    raise exception 'Request is no longer open' using errcode = '22023';
  end if;

  update public.offers
  set status = 'withdrawn'
  where id = v_offer.id and status = 'pending';

  if not found then
    raise exception 'Offer is no longer pending' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.withdraw_pending_offer(uuid) from public, anon;
grant execute on function public.withdraw_pending_offer(uuid) to authenticated;
