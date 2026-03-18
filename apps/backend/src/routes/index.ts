/**
 * Root API router — mounts all v1 route modules.
 */

import { Router } from 'express';
import { authRouter } from './auth';
import { campaignsRouter } from './campaigns';
import { usersRouter } from './users';
import { contractRouter } from './contracts';
import { paymentRouter } from './payments';
import { messagesRouter } from './messages';
import { notificationsRouter } from './notifications';
import { aiRouter } from './ai';
import { apiLimiter } from '../middleware/rateLimiter';

import { influencerRouter } from './influencer';
import { influencersRouter } from './influencers';
import { brandRouter } from './brand';
import { applicationsRouter } from './applications';
import { analyticsRouter } from './analytics';
import { adminRouter } from './admin';
import { gdprRouter } from './gdpr';

export const apiRouter = Router();

// Apply rate limiting to all API routes
apiRouter.use(apiLimiter);

// Mount sub-routers
apiRouter.use('/auth', authRouter);
apiRouter.use('/campaigns', campaignsRouter);
apiRouter.use('/applications', applicationsRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/influencer', influencerRouter);
apiRouter.use('/influencers', influencersRouter);
apiRouter.use('/brand', brandRouter);
apiRouter.use('/contracts', contractRouter);
apiRouter.use('/payments', paymentRouter);
apiRouter.use('/messages', messagesRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/analytics', analyticsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/gdpr', gdprRouter);
