import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as influencerController from '../controllers/influencer.controller';

export const influencerRouter = Router();

// All influencer routes require authentication and the 'influencer' role (or admin)
influencerRouter.use(authenticate);
influencerRouter.use(requireRole('influencer', 'admin'));

// Profile management
influencerRouter.get('/profile', influencerController.getProfile);
influencerRouter.put('/profile', influencerController.updateProfile);

// Dashboard
influencerRouter.get('/dashboard', influencerController.getDashboard);
