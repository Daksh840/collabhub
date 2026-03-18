import { Router } from 'express';
import { stripe } from '../config/stripe';
import { supabaseAdmin } from '../config/supabase';
import { paymentService } from '../services/payment.service';

const router = Router();

router.post('/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!endpointSecret) {
    console.warn('⚠️ Stripe webhook secret not configured.');
    return res.status(400).send('Webhook secret missing');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    console.error(`⚠️ Stripe Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as any;
        const contractId = paymentIntent.metadata?.contractId;

        if (contractId) {
          await supabaseAdmin
            .from('payments')
            .update({ status: 'held' })
            .eq('stripe_payment_intent_id', paymentIntent.id);
          
          console.log(`[Webhook] Payment held in escrow for contract ${contractId}`);
        }
        break;
      }
      
      case 'transfer.created': {
        const transfer = event.data.object as any;
        const contractId = transfer.metadata?.contractId;
        console.log(`[Webhook] Transfer created successfully for contract ${contractId}`);
        break;
      }

      case 'payment_intent.payment_failed': {
        const failedIntent = event.data.object as any;
        const contractId = failedIntent.metadata?.contractId;
        console.log(`[Webhook] Payment FAILED for contract ${contractId}`);

        if (contractId) {
          // Mark the payment record as failed
          await supabaseAdmin
            .from('payments')
            .update({ status: 'pending' })
            .eq('stripe_payment_intent_id', failedIntent.id);
        }
        break;
      }

      case 'account.updated': {
        const account = event.data.object as any;
        console.log(`[Webhook] Connect account ${account.id} updated — details_submitted: ${account.details_submitted}, charges_enabled: ${account.charges_enabled}`);
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error(`Error processing webhook ${event.type}:`, error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

export { router as webhookRouter };
