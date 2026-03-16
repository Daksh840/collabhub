import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as aiController from '../controllers/ai.controller';

export const aiRouter = Router();

aiRouter.post('/match-influencers', authenticate, aiController.matchInfluencers);
aiRouter.post('/generate-media-kit', authenticate, aiController.generateMediaKit);
aiRouter.post('/suggest-campaign', authenticate, aiController.suggestCampaign);
