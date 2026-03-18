import { Router } from 'express';
import { contractController } from '../controllers/contracts.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/create', contractController.createContract);
router.get('/:id', contractController.getContract);
router.put('/:id/send', contractController.sendContract);
router.post('/:id/sign', contractController.signContract);
router.get('/:id/pdf', contractController.downloadPDF);
router.post('/:id/request-changes', contractController.requestChanges);
router.put('/:id/update-terms', contractController.updateTerms);

export { router as contractRouter };
