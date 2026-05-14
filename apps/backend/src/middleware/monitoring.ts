import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface Event {
  timestamp: number;
  isError: boolean;
}

let requestLog: Event[] = [];
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || '';

const checkErrorRate = async () => {
  const now = Date.now();
  const fiveMinsAgo = now - 5 * 60 * 1000;

  // Prune logs cleanly
  requestLog = requestLog.filter(log => log.timestamp > fiveMinsAgo);

  const total = requestLog.length;
  if (total === 0) return;

  const errors = requestLog.filter(log => log.isError).length;
  const errorRate = (errors / total) * 100;

  if (errorRate > 5 && total > 50) { // Require min volume to prevent noise
    try {
      if (DISCORD_WEBHOOK_URL) {
        await fetch(DISCORD_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: `🚨 **High Error Rate Alert**: ${errorRate.toFixed(1)}% error rate detected in the last 5 minutes (${errors} errors out of ${total} requests).`
          })
        });
      }
    } catch (e) {
      logger.error('Failed to send Discord alert', { error: e });
    }
  }
};

// Check every 1 minute continuously mapping the last 5 min rolling window
setInterval(checkErrorRate, 60000);

export const requestMonitor = (req: Request, res: Response, next: NextFunction) => {
  const start = process.hrtime();
  res.on('finish', () => {
    const isError = res.statusCode >= 500;
    requestLog.push({ timestamp: Date.now(), isError });

    const diff = process.hrtime(start);
    const duration = (diff[0] * 1e3) + (diff[1] * 1e-6);

    // Identify and log slow queries heavily taxing connection pools natively
    if (duration > 500) {
      logger.warn(`🐌 Slow Request Detected: ${req.method} ${req.originalUrl} (${duration.toFixed(2)}ms)`);
    }
  });

  next();
};
