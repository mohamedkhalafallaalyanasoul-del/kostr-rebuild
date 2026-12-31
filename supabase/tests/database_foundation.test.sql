begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(21);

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

select extensions.ok(
  (
    select count(*) = 17
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname = any(array[
        'profiles', 'user_roles', 'trips', 'shipments',
        'shipment_requests', 'offers', 'bookings',
        'booking_status_history', 'conversations',
        'messages', 'notifications', 'platform_settings', 'payment_intents',
        'payment_events', 'platform_commissions', 'payouts', 'payment_refunds'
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

select * from extensions.finish();

rollback;
