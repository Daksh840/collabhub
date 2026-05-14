/**
 * Legacy Stripe config — kept only to avoid import errors in payments.service.ts
 * (the OLD Stripe-based payments service that has been SUPERSEDED by payment.service.ts).
 *
 * DO NOT use this in any new code. This file will be removed once payments.service.ts
 * is fully retired. STRIPE_SECRET_KEY is intentionally not required in the env anymore.
 */

import Stripe from 'stripe';

const key = process.env.STRIPE_SECRET_KEY;

// Graceful no-op: if key is absent we export a dummy instance that will
// throw on actual API calls — but will not crash the server on startup.
export const stripe = new Stripe((key ?? 'sk_dummy_not_configured') as string, {
  apiVersion: '2023-10-16' as any,
});
