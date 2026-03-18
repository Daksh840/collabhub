/**
 * Rate limiting middleware.
 * Protects API endpoints from abuse with configurable windows.
 */

import rateLimit from 'express-rate-limit';

/** General API rate limiter — 100 requests per minute per IP */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

/** Authenticated user limiter — 1000 requests per minute per user */
export const authenticatedLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as any).userId || req.ip || 'unknown',
  message: { error: 'Rate limit exceeded for your account.' },
});

/** Stricter limiter for auth endpoints — 20 requests per 15-minute window */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

/** OTP-specific limiter — 10 OTP requests per hour per IP (spec requirement) */
export const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please try again after an hour.' },
});
