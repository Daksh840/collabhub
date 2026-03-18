import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as influencersController from '../controllers/influencers.controller';

export const influencersRouter: Router = Router();

influencersRouter.use(authenticate);

// Discover influencers (brand)
influencersRouter.get('/', requireRole('brand'), influencersController.discoverInfluencers);
influencersRouter.get('/:id', requireRole('brand'), influencersController.getInfluencerProfile);
influencersRouter.post('/:id/invite', requireRole('brand'), influencersController.inviteInfluencer);
