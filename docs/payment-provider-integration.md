# Payment provider integration contract

KOSTR now has a provider-neutral ledger in migration `00004_payments_foundation.sql`. It is not a payment integration and does not process or hold funds by itself.

## Required adapter responsibilities

A provider adapter must implement:
1. Create a checkout/payment intent using the booking's exact amount and currency.
2. Return a provider intent reference and hosted checkout URL.
3. Verify webhook signatures against the raw request body before trusting any event.
4. Map provider events to a stable provider event ID and the internal payment-intent ID.
5. Call `create_payment_intent_record` when a trusted payment intent is created.
6. Call `confirm_payment_intent` only after a verified success event.
7. Record failures, cancellations, refunds, and payout outcomes idempotently.
8. Reject currency or amount mismatches and unexpected booking states.

## Security requirements

- Never accept a client-supplied "paid" flag as payment confirmation.
- Never expose the Supabase service-role key to a browser or mobile client.
- Webhook signature verification must happen in a trusted server endpoint before calling service-role-only RPCs.
- Persist provider event IDs and process webhooks idempotently.
- Do not mark a booking confirmed until the provider has confirmed payment.
- Do not call the flow escrow, insured, or protected unless the provider contract and local legal arrangements support those claims.

## Business decisions still required

- Select a provider available in the intended launch countries and currencies.
- Confirm merchant onboarding, settlement, refund, dispute, and payout coverage.
- Approve the platform commission rate. The database seeds 5% only as a provisional default; it is not a final commercial decision.
- Set payment expiry, cancellation, refund, and payout timing policies.
- Complete legal, tax, privacy, and consumer-protection review.

## Current status

The database contains payment-intent, event, refund, commission, and payout ledger foundations, including service-role-only RPCs to create payment-intent records, confirm/fail payments, and record/confirm refunds. No provider adapter, webhook endpoint, checkout UI, automated payout, or real-money transaction is implemented.
