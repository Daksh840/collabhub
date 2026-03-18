import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as applicationsController from '../controllers/applications.controller';

export const applicationsRouter: Router = Router();

// All applications routes require authentication
applicationsRouter.use(authenticate);

// Influencer routes
applicationsRouter.post('/', requireRole('influencer'), applicationsController.createApplication);
applicationsRouter.get('/', requireRole('influencer', 'brand'), applicationsController.listApplications);
applicationsRouter.get('/:id', requireRole('influencer', 'brand'), applicationsController.getApplication);
applicationsRouter.put('/:id/withdraw', requireRole('influencer'), applicationsController.withdrawApplication);

// Brand routes — application management
applicationsRouter.put('/:id/shortlist', requireRole('brand'), applicationsController.shortlistApplication);
applicationsRouter.put('/:id/accept', requireRole('brand'), applicationsController.acceptApplication);
applicationsRouter.put('/:id/reject', requireRole('brand'), applicationsController.rejectApplication);
