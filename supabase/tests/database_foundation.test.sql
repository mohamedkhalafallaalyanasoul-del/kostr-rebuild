begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(12);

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

select extensions.ok(
  (
    select count(*) = 11
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname = any(array[
        'profiles', 'user_roles', 'trips', 'shipments',
        'shipment_requests', 'offers', 'bookings',
        'booking_status_history', 'conversations',
        'messages', 'notifications'
      ])
      and c.relrowsecurity
  ),
  'RLS is enabled on all expected application tables'
);

select * from extensions.finish();

rollback;
