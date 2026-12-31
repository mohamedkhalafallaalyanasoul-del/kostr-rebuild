# Scheduled maintenance

KOSTR exposes a protected server endpoint for recurring maintenance:

- `GET /api/cron/maintenance` or `POST /api/cron/maintenance`
- Requires `Authorization: Bearer <CRON_SECRET>`.
- Uses `SUPABASE_SERVICE_ROLE_KEY` only on the server.
- Expires unpaid bookings after the configured `booking_payment_timeout_minutes` value (default 60 minutes), releases reserved trip capacity, reopens the shipment and eligible requests, and records notifications/history.
- Activates approved and paid ad campaigns whose schedule has started and completes campaigns whose end time has passed.

## Deployment configuration

Set these as server-side environment secrets in the hosting provider:

- `SUPABASE_SERVICE_ROLE_KEY` — the Supabase service-role secret. Never expose it with a `NEXT_PUBLIC_` prefix, commit it, or paste it into chat.
- `CRON_SECRET` — a long random secret used by the scheduler to authorize calls.

Configure the hosting provider's cron/scheduler to call the endpoint every 5–15 minutes with the bearer token. The endpoint is implemented but no hosting provider or schedule has been assumed/configured in this repository. Monitor HTTP 5xx responses and the JSON counters.

The maintenance endpoint does not process payments or verify payment-provider webhooks. It only expires unpaid bookings and refreshes advertising campaign schedule states. Payment capture, refund, payout, and signed webhook handling still require a selected provider integration.
