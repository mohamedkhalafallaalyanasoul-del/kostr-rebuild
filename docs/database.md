# Database outline (Phase 1 preparation)

This file describes the intended schema for later phases.  
**No migrations have been applied yet.** Tables do not exist in any Supabase project linked to this repository.

## Core tables (planned)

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

### Payments (Phase 4+)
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

## Rules for future migrations

1. Every change goes into `supabase/migrations/`.
2. RLS must be enabled on every table that holds user data.
3. Policies must be tested, not only written.
4. Capacity reservation on trips must be atomic (prevent double-booking).
5. Never store sensitive document images in public buckets.

## Current status

- Supabase clients exist in `lib/supabase/`.
- Environment variables are documented in `.env.example`.
- No tables, no RLS policies, no seed data yet.
