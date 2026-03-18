/**
 * Sentry initialization for backend error tracking.
 * Import this at the very top of index.ts to instrument all routes.
 */

import * as Sentry from '@sentry/node';
import { env } from './env';

const SENTRY_DSN = process.env.SENTRY_DSN || '';

export function initSentry() {
  if (!SENTRY_DSN) {
    console.warn('[Sentry] No DSN configured — error tracking disabled.');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === 'production' ? 0.2 : 1.0,
    integrations: [
      Sentry.httpIntegration(),
      Sentry.expressIntegration(),
    ],
  });

  console.log(`[Sentry] Initialized for ${env.NODE_ENV}`);
}

export { Sentry };
