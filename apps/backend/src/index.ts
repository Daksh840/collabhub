/**
 * Express server entry point.
 * Configures middleware pipeline and mounts route handlers.
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { apiRouter } from './routes';
import { logger } from './utils/logger';
import './workers'; // Initialize BullMQ workers

const app = express();

// ─── Security ──────────────────────────────────────────────────
app.use(helmet());

// CORS: Whitelist only known app domains
const allowedOrigins = [
  env.CORS_ORIGIN,
  'https://admin.collabhub.app',
  'https://collabhub.app',
  'http://localhost:3000', // Admin dev
  'http://localhost:8081', // Expo dev
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }),
);

// ─── Logging ───────────────────────────────────────────────────
app.use(morgan('dev'));

// ─── Webhooks (Must be parsed as Raw before express.json) ──────
import { webhookRouter } from './routes/webhooks';
app.use('/api/v1/webhooks', express.raw({ type: 'application/json' }), webhookRouter);

// ─── Body Parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ──────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  const checks: Record<string, string> = { status: 'ok' };

  // DB connectivity
  try {
    const { supabaseAdmin } = await import('./config/supabase');
    const { error } = await supabaseAdmin.from('users').select('id', { count: 'exact', head: true });
    checks.db = error ? 'error' : 'connected';
  } catch {
    checks.db = 'unreachable';
  }

  // Redis connectivity
  try {
    const { default: IORedis } = await import('ioredis');
    const redis = new IORedis(env.REDIS_URL, { connectTimeout: 2000, lazyConnect: true });
    await redis.connect();
    await redis.ping();
    checks.redis = 'connected';
    await redis.quit();
  } catch {
    checks.redis = 'unreachable';
  }

  const isHealthy = checks.db === 'connected';
  checks.version = '1.0.0';
  checks.timestamp = new Date().toISOString();

  res.status(isHealthy ? 200 : 503).json(checks);
});

// ─── API Routes ────────────────────────────────────────────────
app.use('/api/v1', apiRouter);

// ─── Global Error Handler (must be last) ───────────────────────
app.use(errorHandler);

// ─── Start Server ──────────────────────────────────────────────
app.listen(env.PORT, () => {
  logger.info(`🚀 CollabHub API running on http://localhost:${env.PORT}`);
  logger.info(`📋 Environment: ${env.NODE_ENV}`);
});

export default app;
