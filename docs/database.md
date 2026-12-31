# Database implementation status

The repository contains versioned Supabase migrations. A committed migration is not proof that it has been applied to a Supabase project; deployment state must be checked separately.

## Migrations

- `00001_profiles.sql` — creates the profile table, own-row RLS policies, a restricted set of client-updatable columns, and the auth-user profile trigger.
- The duplicate `00001_profiles_placeholder.sql` was removed from the Phase 2 branch because two files with the same migration version can break migration ordering.

## Planned schema domains

### Identity & users
- `profiles` — extends `auth.users`
- `user_roles`
- `user_verifications`
- `user_preferences`

### Locations
- `countries`
- `cities`
- `currencies`

### Marketplace
- `trips`
- `trip_capacity_logs`
- `shipments`
- `shipment_items`
- `shipment_images`
- `recipients`
- `shipment_requests`
- `offers`
- `bookings`
- `booking_status_history`

### Communication
- `conversations`
- `conversation_members`
- `messages`
- `message_attachments`

### Payments (later phase)
- `payments`
- `payment_events`
- `payment_refunds`
- `payouts`
- `platform_commissions`

### Trust & safety
- `reviews`
- `disputes`
- `dispute_evidence`
- `handover_confirmations`
- `delivery_confirmations`
- `prohibited_item_categories`

### Agencies & ads
- `agencies`
- `advertisements`
- `advertising_campaigns`
- `ad_impressions` / `ad_clicks`

### Platform
- `notifications`
- `platform_settings`
- `admin_audit_logs`

## Non-negotiable database rules

1. Enable RLS on every table exposed through the Supabase API.
2. Test policies with multiple authenticated identities and the anon role.
3. Reserve trip capacity atomically in a database transaction; never rely on a client-side availability check.
4. Keep identity and verification decisions server-controlled.
5. Store private identity documents only in private storage buckets with narrow access policies.
6. Do not represent a payment as escrow or insured unless the selected provider and applicable legal arrangements actually support that claim.

## Verification still required

- Apply migrations to a disposable Supabase project and verify a clean migration run.
- Test signup-trigger behavior and profile permissions as authenticated and anonymous users.
- Confirm the migration history of any existing Supabase project before applying or reconciling migrations.
- The repository does not currently prove that any migration has been applied to a live Supabase project.
