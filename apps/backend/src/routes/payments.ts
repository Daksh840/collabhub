import { Router } from 'express';
import { paymentController } from '../controllers/payments.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Escrow
router.post('/create-escrow', paymentController.createEscrow);
router.post('/release/:contractId', paymentController.releaseEscrow);
router.post('/dispute/:contractId', paymentController.raiseDispute);
router.get('/history', paymentController.getPaymentHistory);

// Subscriptions
router.post('/subscriptions/create', paymentController.createSubscription);
router.put('/subscriptions/upgrade', paymentController.upgradeSubscription);
router.delete('/subscriptions', paymentController.cancelSubscription);
router.get('/subscriptions/plans', paymentController.getPlans);

// Connect
router.post('/connect/onboard', paymentController.onboardConnect);
router.get('/connect/status', paymentController.getConnectStatus);

export { router as paymentRouter };
