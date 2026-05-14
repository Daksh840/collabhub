import Razorpay from 'razorpay';
import crypto from 'crypto';
import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';

export const PLAN_CONFIG = {
  starter: { amount: 2999, planEnvKey: 'RAZORPAY_PLAN_STARTER', label: 'Starter Brand' },
  growth: { amount: 5999, planEnvKey: 'RAZORPAY_PLAN_GROWTH', label: 'Growth Brand' },
  agency: { amount: 9999, planEnvKey: 'RAZORPAY_PLAN_AGENCY', label: 'Agency Brand' },
  influencer_pro: { amount: 499, planEnvKey: 'RAZORPAY_PLAN_INFLUENCER_PRO', label: 'Influencer Pro' },
} as const;

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || '',
});

export const paymentService = {
  // ─── Orders (one-time escrow payments) ────────────────────────
  async createOrder(amount: number, currency = 'INR', receipt: string) {
    const options = {
      amount: Math.round(amount * 100), // paise
      currency,
      receipt,
      payment_capture: 1,
    };
    return await razorpay.orders.create(options);
  },

  verifyPayment(orderId: string, paymentId: string, signature: string) {
    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const generated = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return generated === signature;
  },

  // ─── Escrow helpers (called by contract flow) ──────────────────
  async createEscrowPayment(contractId: string) {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('*, campaigns!inner(title, budget_max)')
      .eq('id', contractId)
      .single();
    if (error || !contract) throw createAppError('Contract not found', 404);

    const amount = contract.terms?.agreed_rate || contract.campaigns?.budget_max || 0;
    const order = await this.createOrder(amount, 'INR', `escrow-${contractId}`);

    await supabaseAdmin.from('payments').insert({
      contract_id: contractId,
      amount,
      currency: 'INR',
      status: 'pending',
      razorpay_order_id: order.id,
    });

    return { orderId: order.id, amount };
  },

  async releasePayment(contractId: string) {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('influencer_id, terms')
      .eq('id', contractId)
      .single();
    if (error || !contract) throw createAppError('Contract not found', 404);

    // Look up influencer's fund account for payout
    const { data: inf } = await supabaseAdmin
      .from('influencers')
      .select('razorpay_fund_account_id')
      .eq('id', contract.influencer_id)
      .single();

    if (!inf?.razorpay_fund_account_id) {
      throw createAppError('Influencer has not completed bank account onboarding', 400);
    }

    const amount = contract.terms?.agreed_rate || 0;
    const payout = await this.createPayout(inf.razorpay_fund_account_id, amount);

    await supabaseAdmin
      .from('payments')
      .update({ status: 'released', razorpay_payout_id: payout.id })
      .eq('contract_id', contractId);

    return payout;
  },

  async raiseDispute(contractId: string, reason: string) {
    await supabaseAdmin
      .from('payments')
      .update({ status: 'disputed' })
      .eq('contract_id', contractId);

    await supabaseAdmin.from('contracts').update({ status: 'disputed' }).eq('id', contractId);
    return { disputed: true, reason };
  },

  // ─── Subscriptions ─────────────────────────────────────────────
  async createSubscription(userId: string, role: string, planId: string, email: string) {
    // Create or retrieve Razorpay customer
    const { data: existing } = await supabaseAdmin
      .from('subscriptions')
      .select('razorpay_customer_id')
      .eq('user_id', userId)
      .single();

    let customerId = existing?.razorpay_customer_id;
    if (!customerId) {
      const customer = await razorpay.customers.create({ email });
      customerId = customer.id;
    }

    const sub = await razorpay.subscriptions.create({
      plan_id: planId,
      customer_notify: 1,
      total_count: 12, // 1 year
    });

    await supabaseAdmin.from('subscriptions').upsert({
      user_id: userId,
      role,
      razorpay_customer_id: customerId,
      razorpay_subscription_id: sub.id,
      plan_id: planId,
      status: 'pending', // webhook activates it
    });

    return sub;
  },

  async upgradeSubscription(userId: string, newPlanId: string) {
    // Razorpay doesn't support in-place plan change — cancel and recreate
    const { data: existing } = await supabaseAdmin
      .from('subscriptions')
      .select('razorpay_subscription_id, role')
      .eq('user_id', userId)
      .single();

    if (!existing?.razorpay_subscription_id) {
      throw createAppError('No active subscription found', 404);
    }

    await razorpay.subscriptions.cancel(existing.razorpay_subscription_id, false);

    const { data: user } = await supabaseAdmin.from('users').select('email').eq('auth_id', userId).single();

    return this.createSubscription(userId, existing.role, newPlanId, user?.email || '');
  },

  async cancelSubscription(userId: string) {
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('razorpay_subscription_id')
      .eq('user_id', userId)
      .single();

    if (!sub?.razorpay_subscription_id) throw createAppError('No active subscription', 404);

    await razorpay.subscriptions.cancel(sub.razorpay_subscription_id, false);
    await supabaseAdmin.from('subscriptions').update({ status: 'canceled', plan_id: 'free' }).eq('user_id', userId);
    return { canceled: true };
  },

  // ─── Razorpay Route / Payout Infrastructure ────────────────────
  async createContact(influencer: { name: string; email: string }) {
    return await razorpay.customers.create({
      name: influencer.name,
      email: influencer.email,
      notes: { role: 'influencer' },
    });
  },

  async createFundAccount(contactId: string, bankDetails: { name: string; ifsc: string; account_number: string }) {
    return await (razorpay.fundAccount as any).create({
      contact_id: contactId,
      account_type: 'bank_account',
      bank_account: {
        name: bankDetails.name,
        ifsc: bankDetails.ifsc,
        account_number: bankDetails.account_number,
      },
    });
  },

  async createPayout(fundAccountId: string, amount: number, currency = 'INR') {
    return await (razorpay as any).payouts.create({
      account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER || '',
      fund_account_id: fundAccountId,
      amount: Math.round(amount * 100), // paise
      currency,
      mode: 'IMPS',
      purpose: 'payout',
      queue_if_low_balance: true,
    });
  },

  // ─── Connect / Onboarding (Razorpay Route) ────────────────────
  async getConnectOnboardingLink(userId: string, _reAuthUrl: string, _returnUrl: string) {
    const { data: inf } = await supabaseAdmin
      .from('influencers')
      .select('id, user:users(first_name, last_name, email)')
      .eq('user_id', userId)
      .single();
    if (!inf) throw createAppError('Influencer not found', 404);

    const u = Array.isArray(inf.user) ? inf.user[0] : (inf.user as any);
    const contact = await this.createContact({
      name: `${u.first_name} ${u.last_name}`,
      email: u.email,
    });

    await supabaseAdmin.from('influencers').update({ razorpay_contact_id: contact.id }).eq('id', inf.id);

    // Return a deep-link to the in-app bank details form
    return `collabhub://bank-onboarding?contactId=${contact.id}`;
  },

  async getConnectStatus(userId: string) {
    const { data: inf } = await supabaseAdmin
      .from('influencers')
      .select('razorpay_contact_id, razorpay_fund_account_id')
      .eq('user_id', userId)
      .single();

    return {
      hasContact: !!inf?.razorpay_contact_id,
      hasFundAccount: !!inf?.razorpay_fund_account_id,
      onboardingComplete: !!inf?.razorpay_fund_account_id,
    };
  },

  // ─── Webhook signature validation ─────────────────────────────
  handleWebhook(body: string, signature: string): boolean {
    return Razorpay.validateWebhookSignature(
      body,
      signature,
      process.env.RAZORPAY_WEBHOOK_SECRET || ''
    );
  },
};
