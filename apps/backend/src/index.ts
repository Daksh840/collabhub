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

import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import compression from 'compression';

const app = express();

// Initialize Sentry early so it hooks all required modules natively
Sentry.init({
  dsn: process.env.SENTRY_DSN || '', 
  integrations: [
    nodeProfilingIntegration(),
  ],
  tracesSampleRate: 1.0,
  profilesSampleRate: 1.0,
});

// ─── Security & Performance ────────────────────────────────────
// requestHandler is obsolete in Sentry v10, auto-instrumentation covers it

app.use(helmet());
app.use(compression());

// CORS: Whitelist only known app domains
const allowedOrigins = [
  env.CORS_ORIGIN,
  'https://admin.collabhub.in',  // Vercel admin panel
  'https://collabhub.in',        // GitHub Pages landing
  'http://localhost:3000',        // Admin dev server
  'http://localhost:8081',        // Expo Metro dev server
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
    const { error } = await supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true });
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
Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

// ─── Start Server ──────────────────────────────────────────────
const server = app.listen(env.PORT, () => {
  logger.info(`🚀 CollabHub API running on http://localhost:${env.PORT}`);
  logger.info(`📋 Environment: ${env.NODE_ENV}`);
});

// ─── Graceful Shutdown ─────────────────────────────────────────
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  
  server.close(async () => {
    logger.info('Closed out remaining connections.');
    
    // Attempt DB/Redis/Worker disconnections
    try {
      const { redis } = await import('./config/redis');
      await redis.quit();
      logger.info('Redis connection closed.');
    } catch (e) {
      logger.error('Error closing Redis:', e);
    }
    
    process.exit(0);
  });
  
  // Force close after 10s
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default app;
