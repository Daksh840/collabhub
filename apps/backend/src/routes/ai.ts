import { Router } from 'express';
import { aiController } from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/match-score', aiController.getMatchScore);
router.get('/campaigns-for-influencer/:id', aiController.getRankedCampaigns);
router.get('/influencers-for-campaign/:id', aiController.getRankedInfluencers);
router.post('/generate-brief', aiController.generateBrief);
router.post('/refresh-matches/:influencerId', aiController.refreshMatches);

export { router as aiRouter };
