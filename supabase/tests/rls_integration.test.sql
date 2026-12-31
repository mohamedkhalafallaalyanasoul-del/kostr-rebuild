begin;

select extensions.plan(5);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('10000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
   'rls-sender@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"RLS Sender"}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
   'rls-traveler@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"RLS Traveler"}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated',
   'rls-admin@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"RLS Admin"}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated',
   'rls-outsider@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"RLS Outsider"}'::jsonb, now(), now())
on conflict (id) do nothing;

insert into public.user_roles (user_id, role) values
  ('10000000-0000-0000-0000-000000000001', 'sender'),
  ('10000000-0000-0000-0000-000000000002', 'traveler'),
  ('10000000-0000-0000-0000-000000000003', 'admin')
on conflict (user_id, role) do nothing;

insert into public.shipments (
  id, sender_id, origin_country, origin_city, destination_country, destination_city,
  weight_kg, item_category, item_description, currency_code, status, moderation_status
) values
  ('20000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', 'UG', 'Kampala', 'KE', 'Nairobi',
   1, 'Clothing', 'Clean personal clothing', 'USD', 'open', 'pending'),
  ('20000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000001', 'UG', 'Kampala', 'KE', 'Nairobi',
   1, 'Books', 'Personal books', 'USD', 'open', 'approved')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select extensions.is(
  (select count(*)::integer from public.shipments where id = '20000000-0000-0000-0000-000000000001'),
  1,
  'sender can read their own shipment while it awaits moderation'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select extensions.is(
  (select count(*)::integer from public.shipments where id = '20000000-0000-0000-0000-000000000001'),
  0,
  'traveler cannot discover a shipment before safety approval'
);
select extensions.is(
  (select count(*)::integer from public.shipments where id = '20000000-0000-0000-0000-000000000002'),
  1,
  'traveler can discover an approved open shipment'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000004', true);
select extensions.is(
  (select count(*)::integer from public.profiles where id = '10000000-0000-0000-0000-000000000001'),
  0,
  'unrelated authenticated user cannot read another user profile'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select extensions.is(
  (select count(*)::integer from public.shipments where id = '20000000-0000-0000-0000-000000000001'),
  1,
  'platform admin can read a shipment awaiting moderation'
);

reset role;
select * from extensions.finish();
rollback;
