/**
 * Environment variable validation and typed access.
 * Fails fast on startup if required variables are missing.
 *
 * Hosting: Render.com free web service (backend)
 * Model:   gpt-3.5-turbo (cost-optimised free-tier usage)
 */

import dotenv from 'dotenv';

dotenv.config();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`❌ Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const env = {
  // Server
  PORT: parseInt(optionalEnv('PORT', '3001'), 10),
  NODE_ENV: optionalEnv('NODE_ENV', 'development') as 'development' | 'production' | 'test',
  FRONTEND_URL: optionalEnv('FRONTEND_URL', 'https://collabhub.in'),
  REDIS_URL: optionalEnv('REDIS_URL', 'redis://localhost:6379'),

  // Supabase (free tier)
  SUPABASE_URL: requireEnv('SUPABASE_URL'),
  SUPABASE_ANON_KEY: requireEnv('SUPABASE_ANON_KEY'),
  SUPABASE_SERVICE_ROLE_KEY: requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  SUPABASE_JWT_SECRET: optionalEnv('SUPABASE_JWT_SECRET', ''),

  // Razorpay (payments — India)
  RAZORPAY_KEY_ID: optionalEnv('RAZORPAY_KEY_ID', ''),
  RAZORPAY_KEY_SECRET: optionalEnv('RAZORPAY_KEY_SECRET', ''),
  RAZORPAY_WEBHOOK_SECRET: optionalEnv('RAZORPAY_WEBHOOK_SECRET', ''),
  RAZORPAY_PLAN_STARTER: optionalEnv('RAZORPAY_PLAN_STARTER', ''),
  RAZORPAY_PLAN_GROWTH: optionalEnv('RAZORPAY_PLAN_GROWTH', ''),
  RAZORPAY_PLAN_AGENCY: optionalEnv('RAZORPAY_PLAN_AGENCY', ''),
  RAZORPAY_PLAN_INFLUENCER_PRO: optionalEnv('RAZORPAY_PLAN_INFLUENCER_PRO', ''),

  // OpenAI — using gpt-3.5-turbo to minimise API costs on free tier
  OPENAI_API_KEY: requireEnv('OPENAI_API_KEY'),
  OPENAI_MODEL: optionalEnv('OPENAI_MODEL', 'gpt-3.5-turbo'),

  // Resend (transactional email — free tier)
  RESEND_API_KEY: optionalEnv('RESEND_API_KEY', ''),

  // App
  API_BASE_URL: optionalEnv('API_BASE_URL', 'https://api.collabhub.in'),
  CORS_ORIGIN: optionalEnv('CORS_ORIGIN', 'https://collabhub.in'),
} as const;
