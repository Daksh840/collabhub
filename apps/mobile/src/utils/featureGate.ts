/**
 * Feature Gating System
 * Centralized access control based on user subscription plan.
 */

// ─── Plan Tiers ─────────────────────────────────────────────────────────────
export type BrandPlan = 'free' | 'starter' | 'growth' | 'agency';
export type InfluencerPlan = 'free' | 'pro';

export type FeatureKey =
  | 'BRAND_CREATE_CAMPAIGN'
  | 'BRAND_CAMPAIGNS_LIMIT'
  | 'BRAND_DISCOVER_INFLUENCERS'
  | 'BRAND_ANALYTICS'
  | 'BRAND_TEAM_SEATS'
  | 'INFLUENCER_MEDIA_KIT_AI'
  | 'INFLUENCER_PRIORITY_PLACEMENT'
  | 'INFLUENCER_BENCHMARKS'
  | 'INFLUENCER_ANALYTICS_ADVANCED';

// ─── Plan Limits ────────────────────────────────────────────────────────────
const BRAND_CAMPAIGN_LIMITS: Record<BrandPlan, number> = {
  free: 0,
  starter: 5,
  growth: 20,
  agency: Infinity,
};

const BRAND_TEAM_SEAT_LIMITS: Record<BrandPlan, number> = {
  free: 1,
  starter: 1,
  growth: 3,
  agency: 10,
};

const BRAND_PLAN_RANK: Record<BrandPlan, number> = {
  free: 0,
  starter: 1,
  growth: 2,
  agency: 3,
};

// ─── Feature Requirements ───────────────────────────────────────────────────
interface FeatureRequirement {
  minBrandPlan?: BrandPlan;
  requiresPro?: boolean;
  limitKey?: 'campaigns' | 'seats';
}

const FEATURE_REQUIREMENTS: Record<FeatureKey, FeatureRequirement> = {
  BRAND_CREATE_CAMPAIGN:         { minBrandPlan: 'starter' },
  BRAND_CAMPAIGNS_LIMIT:         { minBrandPlan: 'free', limitKey: 'campaigns' },
  BRAND_DISCOVER_INFLUENCERS:    { minBrandPlan: 'starter' },
  BRAND_ANALYTICS:               { minBrandPlan: 'growth' },
  BRAND_TEAM_SEATS:              { minBrandPlan: 'free', limitKey: 'seats' },
  INFLUENCER_MEDIA_KIT_AI:       { requiresPro: true },
  INFLUENCER_PRIORITY_PLACEMENT: { requiresPro: true },
  INFLUENCER_BENCHMARKS:         { requiresPro: true },
  INFLUENCER_ANALYTICS_ADVANCED: { requiresPro: true },
};

// ─── Upgrade Target ─────────────────────────────────────────────────────────
const UPGRADE_TARGET: Record<FeatureKey, string> = {
  BRAND_CREATE_CAMPAIGN:         'Starter',
  BRAND_CAMPAIGNS_LIMIT:         'Growth',
  BRAND_DISCOVER_INFLUENCERS:    'Starter',
  BRAND_ANALYTICS:               'Growth',
  BRAND_TEAM_SEATS:              'Growth',
  INFLUENCER_MEDIA_KIT_AI:       'Pro',
  INFLUENCER_PRIORITY_PLACEMENT: 'Pro',
  INFLUENCER_BENCHMARKS:         'Pro',
  INFLUENCER_ANALYTICS_ADVANCED: 'Pro',
};

// ─── User Shape ─────────────────────────────────────────────────────────────
export interface UserSubscription {
  role: 'brand' | 'influencer';
  brandPlan?: BrandPlan;
  influencerPlan?: InfluencerPlan;
  campaignsUsed?: number;
  teamSeatsUsed?: number;
}

// ─── Main Gate Function ─────────────────────────────────────────────────────
export function canAccessFeature(user: UserSubscription, feature: FeatureKey): boolean {
  const req = FEATURE_REQUIREMENTS[feature];
  if (!req) return true;

  // Influencer features
  if (req.requiresPro) {
    return user.influencerPlan === 'pro';
  }

  // Brand features
  if (req.minBrandPlan) {
    const userRank = BRAND_PLAN_RANK[user.brandPlan || 'free'];
    const requiredRank = BRAND_PLAN_RANK[req.minBrandPlan];
    if (userRank < requiredRank) return false;
  }

  // Limit checks
  if (req.limitKey === 'campaigns') {
    const limit = BRAND_CAMPAIGN_LIMITS[user.brandPlan || 'free'];
    return (user.campaignsUsed || 0) < limit;
  }
  if (req.limitKey === 'seats') {
    const limit = BRAND_TEAM_SEAT_LIMITS[user.brandPlan || 'free'];
    return (user.teamSeatsUsed || 0) < limit;
  }

  return true;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
export function getFeatureLimit(feature: FeatureKey, plan: BrandPlan): number {
  if (feature === 'BRAND_CAMPAIGNS_LIMIT') return BRAND_CAMPAIGN_LIMITS[plan];
  if (feature === 'BRAND_TEAM_SEATS') return BRAND_TEAM_SEAT_LIMITS[plan];
  return Infinity;
}

export function getUpgradeTarget(feature: FeatureKey): string {
  return UPGRADE_TARGET[feature] || 'Pro';
}

export function getFeatureLabel(feature: FeatureKey): string {
  const labels: Record<FeatureKey, string> = {
    BRAND_CREATE_CAMPAIGN: 'Create Campaigns',
    BRAND_CAMPAIGNS_LIMIT: 'Campaign Limit',
    BRAND_DISCOVER_INFLUENCERS: 'Discover Influencers',
    BRAND_ANALYTICS: 'Advanced Analytics',
    BRAND_TEAM_SEATS: 'Team Seats',
    INFLUENCER_MEDIA_KIT_AI: 'AI Media Kit',
    INFLUENCER_PRIORITY_PLACEMENT: 'Priority Placement',
    INFLUENCER_BENCHMARKS: 'Benchmarking',
    INFLUENCER_ANALYTICS_ADVANCED: 'Advanced Analytics',
  };
  return labels[feature] || feature;
}
