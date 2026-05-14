import { Router } from 'express';
import { paymentService } from '../services/payment.service';
import { supabaseAdmin } from '../config/supabase';
import { logger } from '../utils/logger';

export const webhookRouter = Router();

webhookRouter.post('/razorpay', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const bodyStr = req.body.toString('utf8');

    // Validate HMAC signature — returns false if invalid
    const isValid = paymentService.handleWebhook(bodyStr, signature);
    if (!isValid) {
      res.status(400).send('Invalid signature');
      return;
    }

    const event = JSON.parse(bodyStr);

    switch (event.event) {
      case 'payment.captured': {
        const payment = event.payload.payment.entity;
        // Match by Razorpay order_id stored in razorpay_order_id column
        await supabaseAdmin
          .from('payments')
          .update({ status: 'held' })
          .eq('razorpay_order_id', payment.order_id);
        break;
      }
      case 'payment.failed': {
        const payment = event.payload.payment.entity;
        await supabaseAdmin
          .from('payments')
          .update({ status: 'failed' })
          .eq('razorpay_order_id', payment.order_id);
        logger.error(`Payment failed for order: ${payment.order_id}`);
        break;
      }
      case 'subscription.activated': {
        const sub = event.payload.subscription.entity;
        // Match by Razorpay subscription id stored in razorpay_subscription_id column
        await supabaseAdmin
          .from('subscriptions')
          .update({ status: 'active' })
          .eq('razorpay_subscription_id', sub.id);
        break;
      }
      case 'subscription.charged': {
        // Subscription auto-renewed; no action needed — status stays 'active'
        const sub = event.payload.subscription.entity;
        logger.info(`Subscription ${sub.id} charged successfully.`);
        break;
      }
      case 'subscription.cancelled': {
        const sub = event.payload.subscription.entity;
        await supabaseAdmin
          .from('subscriptions')
          .update({ status: 'canceled', plan_id: 'free' })
          .eq('razorpay_subscription_id', sub.id);
        break;
      }
      case 'payout.processed': {
        const payout = event.payload.payout.entity;
        // Match by Razorpay payout id stored in razorpay_payout_id column
        await supabaseAdmin
          .from('payments')
          .update({ status: 'released' })
          .eq('razorpay_payout_id', payout.id);
        break;
      }
      case 'payout.failed': {
        const payout = event.payload.payout.entity;
        logger.error(`Payout failed: ${payout.id}`);
        await supabaseAdmin
          .from('payments')
          .update({ status: 'payout_failed' })
          .eq('razorpay_payout_id', payout.id);
        break;
      }
      default:
        logger.info(`Unhandled Razorpay event: ${event.event}`);
    }

    res.status(200).send('OK');
  } catch (err) {
    logger.error('Razorpay Webhook Error', { error: err });
    res.status(500).send('Error');
  }
});
