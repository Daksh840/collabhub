/**
 * Structured logger.
 * Uses Winston for production-grade telemetry. Outputs JSON in production, colored logs in dev.
 */

import { createLogger, format, transports } from 'winston';
import { env } from '../config/env';

const { combine, timestamp, printf, colorize, errors, json } = format;

const customFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
  return `[${timestamp}] [${level}] ${stack || message} ${metaStr}`;
});

export const logger = createLogger({
  level: env.NODE_ENV === 'development' ? 'debug' : 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    env.NODE_ENV === 'development' ? combine(colorize(), customFormat) : json()
  ),
  transports: [
    new transports.Console(),
    // Log files to persist errors and combined outputs on disk
    new transports.File({ filename: 'logs/error.log', level: 'error' }),
    new transports.File({ filename: 'logs/combined.log' })
  ]
});
