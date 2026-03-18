import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as campaignsController from '../controllers/campaigns.controller';
import * as applicationsController from '../controllers/applications.controller';

export const campaignsRouter: Router = Router();

// Browse and read (authenticated for now, can be public later if decided)
campaignsRouter.use(authenticate);

campaignsRouter.get('/', campaignsController.listCampaigns);

// Saved campaigns needs to come before /:id so it's not caught as an ID
campaignsRouter.get('/saved', requireRole('influencer'), campaignsController.getSavedCampaigns);

campaignsRouter.get('/:id', campaignsController.getCampaign);

// Brand campaign CRUD
campaignsRouter.post('/', requireRole('brand'), campaignsController.createCampaign);
campaignsRouter.put('/:id', requireRole('brand'), campaignsController.updateCampaign);
campaignsRouter.delete('/:id', requireRole('brand'), campaignsController.deleteCampaign);
campaignsRouter.put('/:id/status', requireRole('brand'), campaignsController.updateCampaignStatus);

// Save/bookmark actions (influencer)
campaignsRouter.post('/:id/save', requireRole('influencer'), campaignsController.saveCampaign);
campaignsRouter.delete('/:id/save', requireRole('influencer'), campaignsController.unsaveCampaign);

// Campaign applicants listing (brand)
campaignsRouter.get('/:campaignId/applications', requireRole('brand'), applicationsController.listCampaignApplications);
