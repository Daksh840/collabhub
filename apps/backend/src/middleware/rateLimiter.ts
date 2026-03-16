/**
 * Rate limiting middleware.
 * Protects API endpoints from abuse with configurable windows.
 */

import rateLimit from 'express-rate-limit';

/** General API rate limiter — 100 requests per 15-minute window */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

/** Stricter limiter for auth endpoints — 10 requests per 15-minute window */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});
