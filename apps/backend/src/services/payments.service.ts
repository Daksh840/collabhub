/**
 * Payments service — Stripe Connect integration for escrow and payouts.
 */

import Stripe from 'stripe';
import { stripe } from '../config/stripe';
import { supabaseAdmin } from '../config/supabase';
import { PaymentStatus, PaymentType, CampaignStatus } from '@collab-hub/shared-types';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export const paymentsService = {
  /**
   * Helper to ensure brand user is calling
   */
  async _getBrandByUserId(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('brands')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Only brands can process payments', 403);
    }
    return data;
  },

  /**
   * Helper to ensure influencer has a connected Stripe account
   */
  async _getInfluencerStripeAccountId(influencerId: string) {
    const { data, error } = await supabaseAdmin
      .from('influencers')
      .select('stripe_account_id')
      .eq('id', influencerId)
      .single();

    if (error || !data?.stripe_account_id) {
      throw createAppError('Influencer must onboard with Stripe before receiving payments', 400);
    }
    return data.stripe_account_id;
  },

  /**
   * Create a PaymentIntent to hold funds in escrow
   */
  async createPaymentIntent(userId: string, campaignId: string, amountCents: number, currency: string = 'usd') {
    const brand = await this._getBrandByUserId(userId);

    // 1. Verify campaign exists and belongs to brand
    const { data: campaign, error: capErr } = await supabaseAdmin
      .from('campaigns')
      .select('id, title')
      .eq('id', campaignId)
      .eq('brand_id', brand.id)
      .single();

    if (capErr || !campaign) {
      throw createAppError('Campaign not found or unauthorized', 404);
    }

    // 2. Create Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency,
      metadata: {
        campaignId,
        brandId: brand.id,
        type: PaymentType.ESCROW_DEPOSIT
      },
      // capture_method: 'manual', // If we want to capture later. For now, auto-capture into platform balance
    });

    // 3. Record pending payment in DB
    const { data: payment, error: payErr } = await supabaseAdmin
      .from('payments')
      .insert({
        campaign_id: campaignId,
        brand_id: brand.id,
        amount: amountCents / 100, // Convert to main unit for DB
        currency: currency.toUpperCase(),
        status: PaymentStatus.PENDING,
        type: PaymentType.ESCROW_DEPOSIT,
        stripe_payment_intent_id: paymentIntent.id
      })
      .select('id')
      .single();

    if (payErr || !payment) {
      throw createAppError(`Failed to record payment: ${payErr?.message}`, 500);
    }

    return {
      clientSecret: paymentIntent.client_secret,
      paymentId: payment.id
    };
  },

  /**
   * Confirm payment client-side completion and update DB
   */
  async confirmPayment(userId: string, paymentId: string, paymentIntentId: string) {
    const brand = await this._getBrandByUserId(userId);

    // Verify intent status from Stripe directly to prevent client spoofing
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded' && paymentIntent.status !== 'requires_capture') {
      throw createAppError(`Payment intent is in status: ${paymentIntent.status}`, 400);
    }

    // Update DB record
    const { error } = await supabaseAdmin
      .from('payments')
      .update({ status: PaymentStatus.HELD_IN_ESCROW })
      .eq('id', paymentId)
      .eq('brand_id', brand.id)
      .eq('stripe_payment_intent_id', paymentIntentId);

    if (error) {
      throw createAppError(`Failed to update payment status: ${error.message}`, 500);
    }
  },

  /**
   * Release funds from escrow to an influencer (Payout)
   */
  async releaseEscrow(campaignId: string, influencerId: string, amountCents: number) {
    const destinationAccount = await this._getInfluencerStripeAccountId(influencerId);

    try {
      // 1. Create transfer to the connected account
      const transfer = await stripe.transfers.create({
        amount: amountCents,
        currency: 'usd',
        destination: destinationAccount,
        metadata: {
          campaignId,
          influencerId
        }
      });

      // 2. Record the payout in our DB
      const { error } = await supabaseAdmin
        .from('payments')
        .insert({
          campaign_id: campaignId,
          influencer_id: influencerId,
          amount: amountCents / 100,
          currency: 'USD',
          status: PaymentStatus.RELEASED,
          type: PaymentType.MILESTONE_PAYOUT,
          stripe_transfer_id: transfer.id
        });

      if (error) {
        // We log this critical error, but the transfer succeeded. Needs manual intervention.
        logger.error('CRITICAL: Stripe transfer succeeded but DB insert failed', { transferId: transfer.id, error });
        throw createAppError('Transfer succeeded but DB tracking failed', 500);
      }

      return transfer;

    } catch (err: any) {
      throw createAppError(`Failed to release escrow: ${err.message}`, 500);
    }
  },

  /**
   * Start Stripe Connect Express onboarding for an influencer
   */
  async createConnectOnboardingLink(userId: string) {
    // 1. Verify user is influencer
    const { data: influencer, error: infErr } = await supabaseAdmin
      .from('influencers')
      .select('id, stripe_account_id, user:users(email, first_name, last_name)')
      .eq('user_id', userId)
      .single();

    if (infErr || !influencer) {
      throw createAppError('User not found or not an influencer', 404);
    }

    let accountId = influencer.stripe_account_id;

    // 2. Create Express account if they don't have one
    if (!accountId) {
      const u = Array.isArray(influencer.user) ? influencer.user[0] : influencer.user;
      const account = await stripe.accounts.create({
        type: 'express',
        email: u!.email,
        capabilities: {
          transfers: { requested: true },
        },
        business_profile: {
          url: `${process.env.FRONTEND_URL || 'https://collabhub.in'}/influencer/${influencer.id}`,
          name: `${u!.first_name} ${u!.last_name}`,
        }
      });

      accountId = account.id;

      // Save the account ID
      await supabaseAdmin
        .from('influencers')
        .update({ stripe_account_id: accountId })
        .eq('id', influencer.id);
    }

    // 3. Create account link
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${process.env.FRONTEND_URL || 'collabhub://'}/stripe/refresh`, // App deep link
      return_url: `${process.env.FRONTEND_URL || 'collabhub://'}/stripe/return`,
      type: 'account_onboarding',
    });

    return accountLink.url;
  },

  /**
   * Get payment history for current user (Brand or Influencer)
   */
  async getPaymentHistory(userId: string) {
    // Determine role and DB ID
    const { data: user } = await supabaseAdmin.from('users').select('role').eq('auth_id', userId).single();
    
    let query = supabaseAdmin.from('payments').select('*, campaign:campaigns(title)').order('created_at', { ascending: false });

    if (user?.role === 'brand') {
      const { data: brand } = await supabaseAdmin.from('brands').select('id').eq('user_id', userId).single();
      if (brand) query = query.eq('brand_id', brand.id);
    } else if (user?.role === 'influencer') {
      const { data: inf } = await supabaseAdmin.from('influencers').select('id').eq('user_id', userId).single();
      if (inf) query = query.eq('influencer_id', inf.id);
    } else {
      throw createAppError('Role not supported for payment history', 400);
    }

    const { data, error } = await query;
    
    if (error) throw createAppError(`Failed to fetch history: ${error.message}`, 500);
    return data;
  },

  /**
   * Process incoming Stripe webhooks
   */
  async handleWebhook(rawBody: any, signature: string) {
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err: any) {
      throw new Error(`Webhook signature verification failed: ${err.message}`);
    }

    // Handle events
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        // The client confirm logic handles this for faster UX, but we can do a background sync here
        if (paymentIntent.metadata.campaignId) {
          await supabaseAdmin
            .from('payments')
            .update({ status: PaymentStatus.HELD_IN_ESCROW })
            .eq('stripe_payment_intent_id', paymentIntent.id);
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const failedIntent = event.data.object as Stripe.PaymentIntent;
        await supabaseAdmin
          .from('payments')
          .update({ status: PaymentStatus.FAILED })
          .eq('stripe_payment_intent_id', failedIntent.id);
        break;
      }

      case 'account.updated': {
        const account = event.data.object as Stripe.Account;
        // If an influencer finished onboarding
        if (account.details_submitted) {
          // This could trigger a notification back to the user
          logger.info('Stripe Connect account finished onboarding', { accountId: account.id });
        }
        break;
      }

      default:
        logger.info('Unhandled Stripe event type', { eventType: event.type });
    }
  }
};
