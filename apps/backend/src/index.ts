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

const app = express();

// ─── Security ──────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);

// ─── Logging ───────────────────────────────────────────────────
app.use(morgan('dev'));

// ─── Body Parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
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
