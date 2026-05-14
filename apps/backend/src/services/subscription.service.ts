import { paymentService } from './payment.service';
import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';

const TIER_PLAN_ENV_KEY: Record<string, string> = {
  starter: 'RAZORPAY_PLAN_STARTER',
  growth: 'RAZORPAY_PLAN_GROWTH',
  agency: 'RAZORPAY_PLAN_AGENCY',
  influencer_pro: 'RAZORPAY_PLAN_INFLUENCER_PRO',
};

export const subscriptionService = {

  async createBrandSubscription(brandId: string, tier: 'starter' | 'growth' | 'agency') {
    const planEnvKey = TIER_PLAN_ENV_KEY[tier] as string;
    const planId = process.env[planEnvKey] || '';
    if (!planId) throw createAppError(`Razorpay plan ID not configured for tier: ${tier}`, 500);

    const { data: brandUser } = await supabaseAdmin
      .from('users')
      .select('email')
      .eq('auth_id', brandId)
      .single();

    if (!brandUser?.email) throw createAppError('Brand user not found', 404);

    return paymentService.createSubscription(brandId, 'brand', planId, brandUser.email);
  },

  async upgradeSubscription(brandId: string, newTier: 'starter' | 'growth' | 'agency') {
    const planEnvKey = TIER_PLAN_ENV_KEY[newTier] as string;
    const newPlanId = process.env[planEnvKey] || '';
    if (!newPlanId) throw createAppError(`Razorpay plan ID not configured for tier: ${newTier}`, 500);

    // upgradeSubscription in payment.service.ts handles the cancel + recreate flow
    // because Razorpay does not support in-place plan changes
    return paymentService.upgradeSubscription(brandId, newPlanId);
  },

  async cancelSubscription(brandId: string) {
    return paymentService.cancelSubscription(brandId);
  },

  async checkSubscriptionStatus(userId: string) {
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('plan_id, status')
      .eq('user_id', userId)
      .single();

    return {
      tier: sub?.plan_id || 'free',
      status: sub?.status || 'inactive',
    };
  },

  async createInfluencerProSubscription(influencerId: string) {
    const planId = process.env.RAZORPAY_PLAN_INFLUENCER_PRO || '';
    if (!planId) throw createAppError('Razorpay influencer pro plan ID not configured', 500);

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('email')
      .eq('auth_id', influencerId)
      .single();

    if (!user?.email) throw createAppError('Influencer user not found', 404);

    return paymentService.createSubscription(influencerId, 'influencer', planId, user.email);
  },
};
