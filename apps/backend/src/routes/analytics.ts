/**
 * Analytics routes — brand, influencer, and admin dashboards.
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as analyticsController from '../controllers/analytics.controller';

export const analyticsRouter = Router();

// Brand analytics
analyticsRouter.get('/brand/overview', authenticate, analyticsController.getBrandOverview);
analyticsRouter.get('/brand/campaign/:id', authenticate, analyticsController.getBrandCampaignReport);
analyticsRouter.get('/brand/spend', authenticate, analyticsController.getBrandSpend);
analyticsRouter.get('/brand/funnel', authenticate, analyticsController.getBrandFunnel);
analyticsRouter.get('/brand/niches', authenticate, analyticsController.getBrandNiches);
analyticsRouter.get('/brand/insights', authenticate, analyticsController.getBrandInsights);

// Influencer analytics
analyticsRouter.get('/influencer/overview', authenticate, analyticsController.getInfluencerOverview);
analyticsRouter.get('/influencer/earnings', authenticate, analyticsController.getInfluencerEarnings);
analyticsRouter.get('/influencer/benchmarks', authenticate, analyticsController.getInfluencerBenchmarks);
analyticsRouter.get('/influencer/earnings/export', authenticate, analyticsController.exportInfluencerEarnings);

// Admin analytics (admin role enforced at controller level or add admin middleware)
analyticsRouter.get('/admin/overview', authenticate, analyticsController.getAdminOverview);
