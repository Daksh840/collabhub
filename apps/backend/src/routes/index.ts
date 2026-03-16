/**
 * Root API router — mounts all v1 route modules.
 */

import { Router } from 'express';
import { authRouter } from './auth';
import { campaignsRouter } from './campaigns';
import { usersRouter } from './users';
import { paymentsRouter } from './payments';
import { messagesRouter } from './messages';
import { notificationsRouter } from './notifications';
import { aiRouter } from './ai';
import { apiLimiter } from '../middleware/rateLimiter';

export const apiRouter = Router();

// Apply rate limiting to all API routes
apiRouter.use(apiLimiter);

// Mount sub-routers
apiRouter.use('/auth', authRouter);
apiRouter.use('/campaigns', campaignsRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/messages', messagesRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/ai', aiRouter);
