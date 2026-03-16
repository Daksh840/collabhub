/**
 * Stripe client initialization.
 * Uses the secret key for server-side payment operations.
 */

import Stripe from 'stripe';
import { env } from './env';

export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10',
  typescript: true,
});
