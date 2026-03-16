import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as campaignsController from '../controllers/campaigns.controller';

export const campaignsRouter = Router();

campaignsRouter.get('/', campaignsController.listCampaigns);
campaignsRouter.get('/:id', campaignsController.getCampaign);
campaignsRouter.post('/', authenticate, campaignsController.createCampaign);
campaignsRouter.put('/:id', authenticate, campaignsController.updateCampaign);
campaignsRouter.delete('/:id', authenticate, campaignsController.deleteCampaign);
campaignsRouter.post('/:id/apply', authenticate, campaignsController.applyToCampaign);
campaignsRouter.get('/:id/applications', authenticate, campaignsController.listApplications);
