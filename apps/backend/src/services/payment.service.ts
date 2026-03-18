import { stripe } from '../config/stripe';
import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';
import { notificationsService } from './notifications.service';
import { NotificationType } from '@collab-hub/shared-types';

const PLATFORM_FEE_PERCENT = 0.08; // 8%

// Plan definitions from spec
export const PLAN_CONFIG: Record<string, { name: string; priceInr: number; features: string[] }> = {
  starter: { name: 'Starter', priceInr: 2999, features: ['5 active campaigns', 'Basic analytics'] },
  growth:  { name: 'Growth',  priceInr: 5999, features: ['20 active campaigns', 'AI features', '3 team seats'] },
  agency:  { name: 'Agency',  priceInr: 9999, features: ['Unlimited campaigns', 'White-label', 'API access', '10 team seats'] },
  pro:     { name: 'Pro (Influencer)', priceInr: 499, features: ['AI media kit', 'Priority placement', 'Advanced analytics'] },
};

export const paymentService = {

  /**
   * STEP 1: ESCROW
   * Brand pays the full contract amount to the platform.
   * This creates a Stripe PaymentIntent.
   */
  async createEscrowPayment(contractId: string) {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('*, campaigns(brand_id)')
      .eq('id', contractId)
      .single();

    if (error || !contract) throw createAppError('Contract not found', 404);
    if (contract.status !== 'active') throw createAppError('Contract must be active to fund escrow', 400);

    const amount = contract.terms.agreed_rate;
    // Stripe expects smallest currency unit (e.g. paise for INR, cents for USD)
    const amountInSmallestUnit = Math.round(amount * 100);
    const platformFee = amount * PLATFORM_FEE_PERCENT;

    // 1. Create PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInSmallestUnit,
      currency: 'inr',
      metadata: { contractId, type: 'escrow' },
      description: `Escrow for Contract ${contract.contract_number}`,
      // Optionally attach customer ID if brand has a registered Stripe Customer
    });

    // 2. Record Pending Escrow in DB
    const { data: payment, error: insertErr } = await supabaseAdmin
      .from('payments')
      .insert({
        contract_id: contract.id,
        stripe_payment_intent_id: paymentIntent.id,
        amount,
        platform_fee: platformFee,
        status: 'pending' // Webhook will flip this to 'held' when successful
      })
      .select('*')
      .single();

    if (insertErr) throw createAppError('Failed to record payment intent', 500);

    // Notify influencer that payment was escrowed
    await notificationsService.notify(contract.influencer_id, NotificationType.PAYMENT_ESCROWED, {
      contractId,
      campaignTitle: contract.campaigns?.title || 'your campaign' // Assuming campaigns(title) is populated or we fetched it
    });

    return {
      paymentId: payment.id,
      clientSecret: paymentIntent.client_secret,
    };
  },

  /**
   * STEP 2: RELEASE
   * Brand marks complete -> Platform transfers 92% to Influencer's connected account.
   */
  async releasePayment(contractId: string) {
    const { data: payment, error } = await supabaseAdmin
      .from('payments')
      .select('*, contracts!inner(influencer_id)')
      .eq('contract_id', contractId)
      .single();

    if (error || !payment) throw createAppError('Payment escrow not found', 404);
    if (payment.status !== 'held') throw createAppError('Payment is not held in escrow', 400);

    // Get influencer's Stripe Connect ID
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('stripe_customer_id') // We reuse this field or could have a distinct connect_account_id
      .eq('user_id', payment.contracts.influencer_id)
      .single();

    const connectAccountId = sub?.stripe_customer_id;
    if (!connectAccountId) throw createAppError('Influencer has not onboarded to Stripe Connect', 400);

    const payoutAmount = payment.amount - payment.platform_fee;
    const payoutSmallestUnit = Math.round(payoutAmount * 100);

    // 1. Create Stripe Transfer (Release funds from platform to Connect account)
    const transfer = await stripe.transfers.create({
      amount: payoutSmallestUnit,
      currency: 'inr',
      destination: connectAccountId,
      metadata: { contractId },
      description: `Payout for Contract ${contractId}`
    });

    // 2. Update Payment + Contract Status
    await supabaseAdmin
      .from('payments')
      .update({ stripe_transfer_id: transfer.id, status: 'released' })
      .eq('id', payment.id);

    await supabaseAdmin
      .from('contracts')
      .update({ status: 'completed' })
      .eq('id', contractId);

    // Notify influencer that payment was released
    const campaignTitle = payment.contracts?.campaigns?.title || 'your campaign'; // Depending on join depth
    await notificationsService.notify(payment.contracts.influencer_id, NotificationType.PAYMENT_RELEASED, {
      contractId,
      campaignTitle,
      amount: payoutAmount
    });

    console.log(`[Escrow] Released ₹${payoutAmount} to influencer ${payment.contracts.influencer_id}`);

    return transfer;
  },

  /**
   * STEP 3: DISPUTE
   * Halts payment release process and triggers admin review.
   */
  async raiseDispute(contractId: string, reason: string) {
    const { data: payment, error } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('contract_id', contractId)
      .single();

    if (error || !payment) throw createAppError('Payment Escrow not found', 404);
    if (payment.status !== 'held') throw createAppError('Cannot dispute non-held funds', 400);

    await supabaseAdmin
      .from('payments')
      .update({ status: 'disputed' })
      .eq('id', payment.id);

    await supabaseAdmin
      .from('contracts')
      .update({ status: 'disputed' })
      .eq('id', contractId);

    // Insert dispute record as an admin notification for review
    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: null,
        type: 'dispute',
        title: 'Payment Dispute Raised',
        body: `Contract ${contractId} has been disputed. Reason: ${reason}`,
        data: { contractId, paymentId: payment.id, reason },
        read: false
      });
      console.log(`[Dispute] Admin notification created for contract ${contractId}`);
    } catch (notifErr: any) {
      // Non-blocking: if notifications table doesn't exist yet, just log
      console.warn(`[Dispute] Could not create admin notification:`, notifErr.message);
    }

    console.log(`[Dispute Raised] Contract: ${contractId}. Reason: ${reason}`);

    return { message: 'Dispute recorded. Escrow frozen.' };
  },

  /**
   * INFLUENCER STRIPE CONNECT ONBOARDING
   * Generates an onboarding link for Connect Express accounts
   */
  async getConnectOnboardingLink(influencerId: string, refreshUrl: string, returnUrl: string) {
    let { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', influencerId)
      .single();

    let accountId = sub?.stripe_customer_id;

    if (!accountId) {
      const account = await stripe.accounts.create({ type: 'express' });
      accountId = account.id;

      // Log the account mapping in subscriptions (overloaded field)
      await supabaseAdmin.from('subscriptions').upsert({
        user_id: influencerId,
        role: 'influencer',
        stripe_customer_id: accountId,
        plan_id: 'free' // Default
      });
    }

    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });

    return accountLink.url;
  },

  async getConnectStatus(influencerId: string) {
     const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', influencerId)
      .single();

     if (!sub?.stripe_customer_id) return { onboarded: false };
     
     const account = await stripe.accounts.retrieve(sub.stripe_customer_id);
     return {
       onboarded: account.details_submitted,
       charges_enabled: account.charges_enabled,
       payouts_enabled: account.payouts_enabled
     };
  },

  /**
   * SUBSCRIPTION BILLING (Brands & Pro Influencers)
   */
  async createSubscription(userId: string, role: string, planId: string, email: string) {
    // Basic implementation checking
    let { data: sub } = await supabaseAdmin.from('subscriptions').select('*').eq('user_id', userId).single();
    let customerId = sub?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({ email, metadata: { userId, role } });
      customerId = customer.id;
    }

    // Look up the plan pricing
    const plan = PLAN_CONFIG[planId];
    if (!plan) throw createAppError('Invalid plan ID. Valid plans: starter, growth, agency, pro', 400);

    // Create a real Stripe Checkout Session for subscription
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{
        price_data: {
          currency: 'inr',
          product_data: {
            name: `CollabHub ${plan.name}`,
            description: plan.features.join(', '),
          },
          unit_amount: plan.priceInr * 100, // Convert to paise
          recurring: { interval: 'month' },
        },
        quantity: 1,
      }],
      success_url: `${process.env.API_BASE_URL || 'http://localhost:3001'}/api/v1/payments/subscriptions/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.API_BASE_URL || 'http://localhost:3001'}/api/v1/payments/subscriptions/cancel`,
      metadata: { userId, role, planId },
    });

    // Upsert the subscription record (status will be confirmed via webhook)
    await supabaseAdmin.from('subscriptions').upsert({
      user_id: userId,
      role,
      stripe_customer_id: customerId,
      stripe_subscription_id: session.subscription as string || null,
      plan_id: planId,
      status: 'active'
    });

    return { checkoutUrl: session.url };
  },

  /**
   * Cancel subscription at period end.
   */
  async cancelSubscription(userId: string) {
    const { data: sub, error } = await supabaseAdmin
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !sub) throw createAppError('No active subscription found', 404);

    // If a real Stripe subscription exists, cancel at period end
    if (sub.stripe_subscription_id) {
      await stripe.subscriptions.update(sub.stripe_subscription_id, {
        cancel_at_period_end: true,
      });
    }

    await supabaseAdmin
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('id', sub.id);

    return { message: 'Subscription will cancel at end of current period.' };
  },

  /**
   * Upgrade subscription (prorated).
   */
  async upgradeSubscription(userId: string, newPlanId: string) {
    const plan = PLAN_CONFIG[newPlanId];
    if (!plan) throw createAppError('Invalid plan ID', 400);

    const { data: sub, error } = await supabaseAdmin
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !sub) throw createAppError('No active subscription found', 404);

    // In production: update the Stripe subscription's price item with proration
    // For now, update the plan_id in DB directly
    await supabaseAdmin
      .from('subscriptions')
      .update({ plan_id: newPlanId, status: 'active' })
      .eq('id', sub.id);

    return { message: `Upgraded to ${plan.name} (₹${plan.priceInr}/mo)` };
  },

  /**
   * Influencer Pro subscription (₹499/mo).
   */
  async createInfluencerProSubscription(influencerId: string, email: string) {
    return this.createSubscription(influencerId, 'influencer', 'pro', email);
  }
};
