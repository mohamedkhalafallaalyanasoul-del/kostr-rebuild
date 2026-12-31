# Database implementation status

The repository contains versioned Supabase migrations. A committed migration is not proof that it has been applied to a Supabase project; deployment state must be checked separately.

## Implemented migrations in this branch

- `00001_profiles.sql` — profile table, own-row RLS, restricted client-updatable profile columns, and auth-user profile creation trigger.
- `00002_core_marketplace.sql` — sender/traveler self-selected roles, trips, shipments, shipment requests, offers, bookings, booking history, RLS policies, publish RPCs, and atomic offer acceptance/capacity reservation.
- The duplicate `00001_profiles_placeholder.sql` was removed because two files with the same migration version can break migration ordering.

## Important behavior and current limitations

- Users can self-select only `sender` and `traveler`; `admin` and `agency` cannot be self-assigned.
- A trip or shipment is created as a draft and published through a database function that checks ownership.
- A sender can request a published trip for an open shipment. The trip owner can submit an offer.
- Accepting an offer runs in one database transaction, locks the relevant rows, checks remaining capacity, creates an `awaiting_payment` booking, reserves trip capacity, and rejects competing requests/offers for the shipment.
- No payment provider is integrated. `awaiting_payment` is not proof of payment, escrow, insurance, or a confirmed paid booking.
- Payment timeout, unpaid-booking expiry/capacity release, booking cancellation, later tracking transitions, and dispute workflows are not implemented yet.
- Search and matching UI/API routes are not implemented by these migrations alone.
- Item-category and prohibited-goods review still needs a controlled catalogue and operational moderation; free-text descriptions alone are not a safety control.

## Remaining schema domains

### Identity & users
- `user_verifications`
- `user_preferences`

### Locations
- `countries`
- `cities`
- `currencies`

### Marketplace extensions
- `trip_capacity_logs`
- `shipment_items`
- `shipment_images`
- `recipients`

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
- Test role assignment, RLS isolation, request/offer visibility, and concurrent booking attempts with separate users.
- Verify the database functions and constraints against the target Supabase/PostgreSQL version.
- Confirm the migration history of any existing Supabase project before applying or reconciling migrations.
- The repository does not currently prove that any migration has been applied to a live Supabase project.
