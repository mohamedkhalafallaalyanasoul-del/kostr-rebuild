# Database implementation status

Committed migrations are source-controlled changes, not proof that they have been applied to a Supabase project. Deployment state must be verified separately.

## Migrations in this branch

- `00001_profiles.sql`: profiles, own-row RLS, restricted client-updatable columns, and auth-user profile creation trigger.
- `00002_core_marketplace.sql`: sender/traveler roles, trips, shipments, requests, offers, bookings, booking history, RLS, publishing RPCs, and atomic offer acceptance with capacity reservation.
- `00003_communication.sql`: private booking conversations, member-only messages, notifications, and booking/message notification triggers.
- `00004_payments_foundation.sql`: provider-neutral payment intents/events, commission ledger, payouts/refunds, and service-role-only payment/refund RPCs.
- `00005_trust_safety.sql`: private identity verification submissions, prohibited-item catalogue, booking reviews, disputes, private dispute evidence storage, and controlled dispute opening.
- `00006_agencies_advertising_admin.sql`: agency applications, admin-only moderation functions, paid campaign lifecycle, private campaign analytics events, and admin audit logs.
- `00007_admin_moderation.sql`: admin-only identity verification review, review moderation, dispute resolution, and scoped access to private review documents/evidence.
- `00008_booking_lifecycle_tracking.sql`: partial uniqueness for rebookable cancelled/refunded bookings, two-party handover/delivery confirmations, private tracking history, and service-role unpaid-booking expiry.
- `00009_unpaid_booking_cancellation.sql`: sender/traveler cancellation of unpaid bookings with capacity release and matching-request restoration.
- `00010_shipment_moderation.sql`: admin review gate for shipment publication and sender-controlled resubmission after changes.
- `00011_booking_delivery_proofs.sql`: private handover/delivery proof metadata and storage bucket with booking-party/admin read policies.
- `00012_public_ad_campaign_column_grants.sql`: restricts anonymous campaign reads to public display fields and hides provider payment references.
- The duplicate `00001_profiles_placeholder.sql` was removed to avoid duplicate migration versions.

## Implemented behavior

- Users can self-select only sender/traveler roles; admin/agency cannot be self-assigned.
- Trips and shipments are created and published through authenticated server actions and ownership-checking database functions.
- Senders can submit shipment requests against published trips; trip owners can submit offers.
- Accepting an offer locks the shipment and trip, checks capacity, creates an `awaiting_payment` booking, reserves capacity atomically, and rejects competing requests/offers for the shipment.
- A conversation is created for each booking and restricted to its two parties. Messages and notifications have user-scoped RLS.
- Basic trip route/date filters and request, offer, booking, conversation, notification, profile, agency, campaign-management, and admin queues for agency, campaign, identity, review, and dispute moderation exist.
- Agency campaigns require approval and trusted server-side payment confirmation; only paid, approved, in-window campaigns are publicly readable.
- New shipments are hidden from travelers until an administrator approves the safety review; rejected/needs-changes submissions return to the sender's draft queue.

## Important limitations

- No payment provider is integrated. A provider-neutral ledger exists, but `awaiting_payment` is not proof of payment, escrow, insurance, or a confirmed paid booking. Only a trusted server/webhook with verified provider signatures may call payment confirmation RPCs.
- Unpaid-booking expiry and party-initiated cancellation release capacity and reopen eligible matching requests. Expiry runs through a service-role function and secured scheduled-maintenance endpoint; a deployment scheduler and server secrets must be configured.
- Handover and delivery confirmation milestones, booking-party tracking history, and private handover/delivery proof uploads are implemented. Automated payouts remain outstanding.
- Advanced matching/ranking, message attachments, payment provider callbacks, and full operational moderation remain outstanding.
- Item-category and prohibited-goods review still needs a controlled catalogue and human moderation; free-text descriptions alone are not a safety control.
- Notifications cover booking creation, new messages, payment success/failure, refund confirmation, handover/delivery milestones, and unpaid-booking expiry; complete event coverage and delivery channels are not implemented.

## Remaining schema domains

### Identity and trust
- `user_verifications`, private document storage, verification review/audit records.

### Locations and marketplace extensions
- Remaining: `countries`, `cities`, `currencies`, `trip_capacity_logs`, structured `shipment_items`, shipment media, and recipient/contact profiles.

### Communication and tracking
- Implemented: `conversations`, `conversation_members`, `messages`, `notifications`, `booking_milestones`, `tracking_events`.
- Remaining: `message_attachments`, carrier/airline event ingestion, and live location updates.

### Payments (remaining)
- Provider adapter, hosted checkout, signed webhook endpoint, automated payout execution, settlement reconciliation, and complete refund policy.

### Trust and safety
- `reviews`, `disputes`, `dispute_evidence`, `prohibited_item_categories`.

### Agencies and advertising
- Implemented: `agencies`, `advertising_campaigns`, `ad_campaign_events`, moderation and payment-state controls, campaign impressions/clicks counters, and sponsored placement on trip listings.
- Remaining: actual advertising payment checkout/provider callbacks, creative media upload, billing reconciliation, and more granular targeting/reporting.

### Platform administration
- Implemented: `platform_settings`, `admin_audit_logs`, and admin queues for agencies, campaigns, identity verification, reviews, and disputes.
- Remaining: user suspension/appeals, payout/settlement operations, richer analytics, and complete audit coverage.

## Non-negotiable database rules

1. Enable RLS on every table exposed through the Supabase API.
2. Test policies with multiple authenticated identities and the anon role.
3. Reserve trip capacity atomically in a database transaction; never rely on client-side availability checks.
4. Keep identity and verification decisions server-controlled.
5. Store private identity documents only in private storage buckets with narrow access policies.
6. Do not represent a payment as escrow or insured unless the selected provider and applicable legal arrangements actually support that claim.

## Verification status and remaining checks

- CI applies all 12 migrations to a clean local Supabase stack and runs 73 pgTAP assertions successfully.
- Behavioral RLS tests cover sender-owned shipment visibility, moderation gating for travelers, admin moderation visibility, isolation from an unrelated authenticated user, and anonymous ad-field restrictions.
- Still required on the owner's disposable Supabase project: verify email signup/confirmation, real Storage signed uploads, role changes, conversation privacy, request/offer visibility, payment callback races, capacity concurrency, and unpaid booking expiry under concurrent requests.
- Confirm the migration history of any existing Supabase project before applying or reconciling migrations.
- CI success does not mean migrations have been deployed to a user-owned or production Supabase project.
