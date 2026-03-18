/**
 * Environment variable validation and typed access.
 * Fails fast on startup if required variables are missing.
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
  REDIS_URL: optionalEnv('REDIS_URL', 'redis://localhost:6379'),

  // Supabase
  SUPABASE_URL: requireEnv('SUPABASE_URL'),
  SUPABASE_ANON_KEY: requireEnv('SUPABASE_ANON_KEY'),
  SUPABASE_SERVICE_ROLE_KEY: requireEnv('SUPABASE_SERVICE_ROLE_KEY'),

  // Stripe
  STRIPE_SECRET_KEY: requireEnv('STRIPE_SECRET_KEY'),
  STRIPE_WEBHOOK_SECRET: requireEnv('STRIPE_WEBHOOK_SECRET'),
  STRIPE_CONNECT_CLIENT_ID: optionalEnv('STRIPE_CONNECT_CLIENT_ID', ''),

  // OpenAI
  OPENAI_API_KEY: requireEnv('OPENAI_API_KEY'),
  OPENAI_MODEL: optionalEnv('OPENAI_MODEL', 'gpt-4o'),

  // OneSignal
  ONESIGNAL_APP_ID: optionalEnv('ONESIGNAL_APP_ID', ''),
  ONESIGNAL_API_KEY: optionalEnv('ONESIGNAL_API_KEY', ''),

  // Mixpanel
  MIXPANEL_TOKEN: optionalEnv('MIXPANEL_TOKEN', ''),

  // App
  API_BASE_URL: optionalEnv('API_BASE_URL', 'http://localhost:3001'),
  CORS_ORIGIN: optionalEnv('CORS_ORIGIN', 'http://localhost:8081'),
} as const;
