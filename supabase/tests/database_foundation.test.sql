begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(68);

select extensions.has_table('public', 'profiles', 'profiles table exists');
select extensions.has_table('public', 'user_roles', 'user roles table exists');
select extensions.has_table('public', 'trips', 'trips table exists');
select extensions.has_table('public', 'shipments', 'shipments table exists');
select extensions.has_table('public', 'shipment_requests', 'shipment requests table exists');
select extensions.has_table('public', 'offers', 'offers table exists');
select extensions.has_table('public', 'bookings', 'bookings table exists');
select extensions.has_table('public', 'booking_status_history', 'booking history table exists');
select extensions.has_table('public', 'conversations', 'conversations table exists');
select extensions.has_table('public', 'messages', 'messages table exists');
select extensions.has_table('public', 'notifications', 'notifications table exists');
select extensions.has_table('public', 'platform_settings', 'platform settings table exists');
select extensions.has_table('public', 'payment_intents', 'payment intents table exists');
select extensions.has_table('public', 'payment_events', 'payment events table exists');
select extensions.has_table('public', 'platform_commissions', 'platform commissions table exists');
select extensions.has_table('public', 'payouts', 'payouts table exists');
select extensions.has_table('public', 'payment_refunds', 'payment refunds table exists');
select extensions.has_table('public', 'user_verifications', 'user verification submissions table exists');
select extensions.has_table('public', 'prohibited_item_categories', 'prohibited item catalogue exists');
select extensions.has_table('public', 'reviews', 'reviews table exists');
select extensions.has_table('public', 'disputes', 'disputes table exists');
select extensions.has_table('public', 'dispute_evidence', 'dispute evidence table exists');
select extensions.has_table('public', 'agencies', 'agencies table exists');
select extensions.has_table('public', 'advertising_campaigns', 'advertising campaigns table exists');
select extensions.has_table('public', 'ad_campaign_events', 'advertising analytics events table exists');
select extensions.has_table('public', 'admin_audit_logs', 'admin audit log table exists');
select extensions.has_table('public', 'booking_milestones', 'booking milestones table exists');
select extensions.has_table('public', 'tracking_events', 'tracking events table exists');
select extensions.has_table('public', 'booking_delivery_proofs', 'booking delivery proof metadata table exists');

select extensions.ok(
  (
    select count(*) = 30
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname = any(array[
        'profiles', 'user_roles', 'trips', 'shipments',
        'shipment_requests', 'offers', 'bookings',
        'booking_status_history', 'conversations', 'conversation_members',
        'messages', 'notifications', 'platform_settings', 'payment_intents',
        'payment_events', 'platform_commissions', 'payouts', 'payment_refunds',
        'user_verifications', 'prohibited_item_categories', 'reviews', 'disputes', 'dispute_evidence',
        'agencies', 'advertising_campaigns', 'ad_campaign_events', 'admin_audit_logs',
        'booking_milestones', 'tracking_events', 'booking_delivery_proofs'
      ])
      and c.relrowsecurity
  ),
  'RLS is enabled on all expected application tables'
);

select extensions.ok(
  not pg_catalog.has_function_privilege('authenticated', 'public.confirm_payment_intent(uuid,text)', 'EXECUTE'),
  'authenticated users cannot confirm payments directly'
);
select extensions.ok(
  pg_catalog.has_function_privilege('service_role', 'public.confirm_payment_intent(uuid,text)', 'EXECUTE'),
  'only trusted service role can confirm payments'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.payment_events', 'SELECT'),
  'payment provider event payloads are not readable by users'
);

select extensions.ok(
  pg_catalog.has_column_privilege('anon', 'public.advertising_campaigns', 'title', 'SELECT'),
  'anonymous users can read public campaign display fields'
);
select extensions.ok(
  not pg_catalog.has_column_privilege('anon', 'public.advertising_campaigns', 'provider_payment_reference', 'SELECT'),
  'anonymous users cannot read advertising payment provider references'
);

select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.user_verifications', 'UPDATE'),
  'users cannot self-approve or change verification status'
);
select extensions.ok(
  exists (select 1 from storage.buckets where id = 'identity-documents' and public = false),
  'identity document bucket is private'
);

select extensions.ok(
  exists (select 1 from storage.buckets where id = 'dispute-evidence' and public = false),
  'dispute evidence bucket is private'
);

select extensions.ok(
  exists (select 1 from public.prohibited_item_categories where code = 'unknown_contents' and is_active),
  'unknown parcel contents are flagged in the prohibited-item catalogue'
);

select extensions.ok(
  not pg_catalog.has_function_privilege('authenticated', 'public.confirm_ad_campaign_payment(uuid,text,text)', 'EXECUTE'),
  'authenticated users cannot mark advertising campaigns as paid'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.review_ad_campaign(uuid,boolean,text)', 'EXECUTE'),
  'campaign moderation is exposed only through an admin-checked function'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.admin_audit_logs', 'INSERT'),
  'authenticated users cannot forge admin audit entries'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.ad_campaign_events', 'INSERT'),
  'clients cannot forge advertising analytics events'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('authenticated', 'public.record_ad_campaign_event(uuid,public.ad_event_type,text)', 'EXECUTE'),
  'advertising analytics ingestion is server-only'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.review_agency_application(uuid,boolean,text)', 'EXECUTE'),
  'agency review is exposed only through an admin-checked function'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.review_user_verification(uuid,public.verification_status,text)', 'EXECUTE'),
  'verification review is available only through an admin-checked function'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.moderate_review(uuid,boolean,text)', 'EXECUTE'),
  'review moderation is available only through an admin-checked function'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.resolve_booking_dispute(uuid,public.dispute_status,text)', 'EXECUTE'),
  'dispute resolution is available only through an admin-checked function'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('anon', 'public.review_user_verification(uuid,public.verification_status,text)', 'EXECUTE'),
  'anonymous users cannot review identity documents'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('anon', 'public.moderate_review(uuid,boolean,text)', 'EXECUTE'),
  'anonymous users cannot moderate reviews'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('anon', 'public.resolve_booking_dispute(uuid,public.dispute_status,text)', 'EXECUTE'),
  'anonymous users cannot resolve disputes'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.confirm_booking_handover(uuid,text,text,text)', 'EXECUTE'),
  'booking parties can confirm handover through a controlled function'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.confirm_booking_delivery(uuid,text,text,text)', 'EXECUTE'),
  'booking parties can confirm delivery through a controlled function'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('authenticated', 'public.expire_unpaid_bookings(integer)', 'EXECUTE'),
  'users cannot trigger unpaid booking expiry'
);
select extensions.ok(
  pg_catalog.has_function_privilege('service_role', 'public.expire_unpaid_bookings(integer)', 'EXECUTE'),
  'only trusted server processes can expire unpaid bookings'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.tracking_events', 'INSERT'),
  'tracking events cannot be forged with direct table inserts'
);
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.cancel_unpaid_booking(uuid)', 'EXECUTE'),
  'authenticated booking parties can cancel an unpaid booking through a controlled function'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('anon', 'public.cancel_unpaid_booking(uuid)', 'EXECUTE'),
  'anonymous users cannot cancel bookings'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.bookings', 'UPDATE'),
  'users cannot bypass booking lifecycle functions with direct updates'
);
select extensions.has_column('public', 'shipments', 'moderation_status', 'shipment moderation status is stored in the database');
select extensions.ok(
  pg_catalog.has_function_privilege('authenticated', 'public.review_shipment_moderation(uuid,public.shipment_moderation_status,text)', 'EXECUTE'),
  'authenticated moderation is exposed only through an admin-checked shipment review function'
);
select extensions.ok(
  not pg_catalog.has_function_privilege('anon', 'public.review_shipment_moderation(uuid,public.shipment_moderation_status,text)', 'EXECUTE'),
  'anonymous users cannot moderate shipments'
);
select extensions.ok(
  not pg_catalog.has_column_privilege('authenticated', 'public.shipments', 'moderation_status', 'UPDATE'),
  'senders cannot self-approve shipments by changing moderation status'
);
select extensions.ok(
  pg_catalog.has_table_privilege('authenticated', 'public.booking_delivery_proofs', 'SELECT'),
  'booking parties can read delivery proof metadata through RLS'
);
select extensions.ok(
  pg_catalog.has_table_privilege('authenticated', 'public.booking_delivery_proofs', 'INSERT'),
  'booking parties can submit delivery proof metadata through RLS'
);
select extensions.ok(
  not pg_catalog.has_table_privilege('anon', 'public.booking_delivery_proofs', 'SELECT'),
  'anonymous users cannot read delivery proof metadata'
);
select extensions.ok(
  exists (select 1 from storage.buckets where id = 'delivery-proofs' and public = false),
  'delivery proof storage bucket is private'
);
select extensions.ok(
  exists (select 1 from pg_catalog.pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Booking parties can upload private delivery proof objects'),
  'private delivery proof uploads are guarded by a storage RLS policy'
);

select * from extensions.finish();

rollback;
