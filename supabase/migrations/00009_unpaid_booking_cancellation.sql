-- Allow either booking party to cancel before payment is confirmed.
-- Paid bookings require the provider-backed refund/dispute workflow instead.
create or replace function public.cancel_unpaid_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_booking_id::text, 0)
  );

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found
     or (v_booking.sender_id <> auth.uid() and v_booking.traveler_id <> auth.uid()) then
    raise exception 'Booking not found or access denied' using errcode = '42501';
  end if;

  if v_booking.status <> 'awaiting_payment'
     or exists (
       select 1 from public.payment_intents pi
       where pi.booking_id = v_booking.id and pi.status = 'succeeded'
     ) then
    raise exception 'Only unpaid bookings can be cancelled directly' using errcode = '22023';
  end if;

  update public.trips
  set booked_kg = greatest(0, booked_kg - v_booking.weight_kg),
      status = case when status = 'fully_booked' then 'published'::public.trip_status else status end
  where id = v_booking.trip_id;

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
  values (v_booking.id, 'awaiting_payment', 'cancelled', auth.uid(),
    'Booking cancelled by a booking party before payment confirmation.');

  insert into public.notifications (user_id, notification_type, title, body, target_path)
  values
    (case when auth.uid() = v_booking.sender_id then v_booking.traveler_id else v_booking.sender_id end,
     'booking_cancelled', 'تم إلغاء الحجز / Booking cancelled',
     'ألغى الطرف الآخر الحجز قبل تأكيد الدفع. / The other party cancelled before payment confirmation.',
     '/bookings');
end;
$$;
revoke all on function public.cancel_unpaid_booking(uuid) from public, anon;
grant execute on function public.cancel_unpaid_booking(uuid) to authenticated;
