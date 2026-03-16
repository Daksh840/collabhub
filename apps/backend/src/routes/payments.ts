import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as paymentsController from '../controllers/payments.controller';

export const paymentsRouter = Router();

paymentsRouter.post('/create-intent', authenticate, paymentsController.createPaymentIntent);
paymentsRouter.post('/confirm', authenticate, paymentsController.confirmPayment);
paymentsRouter.get('/history', authenticate, paymentsController.getPaymentHistory);
paymentsRouter.post('/connect/onboard', authenticate, paymentsController.onboardStripeConnect);
paymentsRouter.post('/webhooks/stripe', paymentsController.handleStripeWebhook);
