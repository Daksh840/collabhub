/**
 * Analytics service — all analytics computed via PostgreSQL aggregate queries.
 * Cached in-memory with 15-minute TTL (swap to Redis when scaling).
 */

import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';

// ─── In-Memory Cache (15-min TTL) ───────────────────────────────────────────
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const cache = new Map<string, { data: any; expiresAt: number }>();

function getCached(key: string): any | null {
  const entry = cache.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry.data;
  cache.delete(key);
  return null;
}

function setCache(key: string, data: any): void {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL });
}

// ─── Brand Analytics ────────────────────────────────────────────────────────
export const brandAnalytics = {

  async getOverview(brandId: string) {
    const cacheKey = `brand_overview_${brandId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Total campaigns launched
    const { count: totalCampaigns } = await supabaseAdmin
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', brandId);

    // Total influencers worked with (unique influencers in accepted applications)
    const { data: acceptedApps } = await supabaseAdmin
      .from('applications')
      .select('influencer_id')
      .eq('brand_id', brandId)
      .eq('status', 'accepted');
    const uniqueInfluencers = new Set((acceptedApps || []).map((a: any) => a.influencer_id)).size;

    // Total spent (sum of released payments for this brand's contracts)
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount, contracts!inner(campaigns!inner(brand_id))')
      .eq('contracts.campaigns.brand_id', brandId)
      .eq('status', 'released');
    const totalSpent = (payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);

    // Campaign success rate
    const { count: completedCampaigns } = await supabaseAdmin
      .from('contracts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed')
      .in('campaign_id', 
        ((await supabaseAdmin.from('campaigns').select('id').eq('brand_id', brandId)).data || []).map((c: any) => c.id)
      );
    const successRate = totalCampaigns ? ((completedCampaigns || 0) / totalCampaigns * 100).toFixed(1) : '0';

    // Average match score of hired influencers
    const { data: matchScores } = await supabaseAdmin
      .from('applications')
      .select('match_score')
      .eq('brand_id', brandId)
      .eq('status', 'accepted')
      .not('match_score', 'is', null);
    const avgMatchScore = matchScores && matchScores.length > 0
      ? (matchScores.reduce((s: number, a: any) => s + (a.match_score || 0), 0) / matchScores.length).toFixed(1)
      : null;

    const result = {
      totalCampaigns: totalCampaigns || 0,
      totalInfluencers: uniqueInfluencers,
      totalSpent,
      successRate: parseFloat(successRate),
      avgMatchScore: avgMatchScore ? parseFloat(avgMatchScore) : null,
    };

    setCache(cacheKey, result);
    return result;
  },

  async getSpendOverTime(brandId: string) {
    const cacheKey = `brand_spend_${brandId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Get all released payments for this brand's campaigns, grouped by month
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount, created_at, contracts!inner(campaigns!inner(brand_id))')
      .eq('contracts.campaigns.brand_id', brandId)
      .eq('status', 'released')
      .order('created_at', { ascending: true });

    const monthlySpend: Record<string, number> = {};
    for (const p of (payments || [])) {
      const month = new Date(p.created_at).toISOString().substring(0, 7); // YYYY-MM
      monthlySpend[month] = (monthlySpend[month] || 0) + (p.amount || 0);
    }

    const result = Object.entries(monthlySpend).map(([month, amount]) => ({
      month,
      amount,
    }));

    setCache(cacheKey, result);
    return result;
  },

  async getCampaignReport(brandId: string, campaignId: string) {
    const cacheKey = `brand_campaign_${campaignId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Verify ownership
    const { data: campaign, error: campErr } = await supabaseAdmin
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .eq('brand_id', brandId)
      .single();
    if (campErr || !campaign) throw createAppError('Campaign not found or unauthorized', 404);

    // Get accepted/completed influencers for this campaign
    const { data: apps } = await supabaseAdmin
      .from('applications')
      .select(`
        id, proposed_rate, status, match_score,
        influencer_profiles (
          id, instagram_handle, tiktok_handle, youtube_handle,
          follower_count, engagement_rate, niche
        ),
        contracts (
          status, terms
        )
      `)
      .eq('campaign_id', campaignId)
      .in('status', ['accepted', 'completed']);

    const influencers = (apps || []).map((app: any) => {
      const profile = app.influencer_profiles;
      const contract = app.contracts?.[0] || app.contracts;
      return {
        handle: profile?.instagram_handle || profile?.tiktok_handle || profile?.youtube_handle || 'N/A',
        followers: profile?.follower_count || 0,
        contentType: profile?.niche || 'General',
        estimatedReach: profile?.follower_count || 0,
        engagementRate: profile?.engagement_rate || 0,
        amountPaid: app.proposed_rate || 0,
        matchScore: app.match_score || null,
        deliveryStatus: contract?.status || 'pending',
        deliverables: contract?.terms?.deliverables || [],
      };
    });

    const totalReach = influencers.reduce((s: number, i: any) => s + i.estimatedReach, 0);
    const totalSpend = influencers.reduce((s: number, i: any) => s + i.amountPaid, 0);
    const costPerReach = totalReach > 0 ? (totalSpend / totalReach).toFixed(4) : '0';

    const result = {
      campaign: {
        id: campaign.id,
        title: campaign.title,
        status: campaign.status,
        platform: campaign.platform,
        startDate: campaign.start_date,
        endDate: campaign.end_date,
      },
      influencers,
      summary: {
        totalReach,
        totalSpend,
        costPerReach: parseFloat(costPerReach),
        totalInfluencers: influencers.length,
      },
    };

    setCache(cacheKey, result);
    return result;
  },

  async getApplicationFunnel(brandId: string, campaignId?: string) {
    const cacheKey = `brand_funnel_${brandId}_${campaignId || 'all'}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Get campaign IDs for this brand
    let campaignIds: string[] = [];
    if (campaignId) {
      campaignIds = [campaignId];
    } else {
      const { data } = await supabaseAdmin.from('campaigns').select('id').eq('brand_id', brandId);
      campaignIds = (data || []).map((c: any) => c.id);
    }

    if (campaignIds.length === 0) {
      return { received: 0, shortlisted: 0, accepted: 0, completed: 0 };
    }

    const countByStatus = async (status: string) => {
      const { count } = await supabaseAdmin
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .in('campaign_id', campaignIds)
        .eq('status', status);
      return count || 0;
    };

    // Total received = all statuses
    const { count: totalReceived } = await supabaseAdmin
      .from('applications')
      .select('*', { count: 'exact', head: true })
      .in('campaign_id', campaignIds);

    const result = {
      received: totalReceived || 0,
      shortlisted: await countByStatus('shortlisted') + await countByStatus('accepted') + await countByStatus('completed'),
      accepted: await countByStatus('accepted') + await countByStatus('completed'),
      completed: await countByStatus('completed'),
    };

    setCache(cacheKey, result);
    return result;
  },

  async getTopNiches(brandId: string) {
    const cacheKey = `brand_niches_${brandId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const { data: apps } = await supabaseAdmin
      .from('applications')
      .select('influencer_id, status, campaigns!inner(brand_id), influencer_profiles(niche)')
      .eq('campaigns.brand_id', brandId)
      .in('status', ['accepted', 'completed']);

    const nicheCounts: Record<string, number> = {};
    for (const app of (apps || [])) {
      const niche = (app.influencer_profiles as any)?.niche || 'Other';
      nicheCounts[niche] = (nicheCounts[niche] || 0) + 1;
    }

    const result = Object.entries(nicheCounts)
      .map(([niche, count]) => ({ niche, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    setCache(cacheKey, result);
    return result;
  },

  async getInfluencerInsights(brandId: string) {
    const cacheKey = `brand_insights_${brandId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const { data: apps } = await supabaseAdmin
      .from('applications')
      .select(`
        id, status, match_score, proposed_rate,
        campaigns!inner(brand_id, title),
        influencer_profiles(
          id, user_id, instagram_handle, follower_count, niche, engagement_rate, avatar_url
        ),
        contracts(status, rating)
      `)
      .eq('campaigns.brand_id', brandId)
      .in('status', ['accepted', 'completed']);

    // Best niches by avg match score
    const nicheScores: Record<string, { total: number; count: number }> = {};
    for (const app of (apps || [])) {
      const niche = (app.influencer_profiles as any)?.niche || 'Other';
      if (!nicheScores[niche]) nicheScores[niche] = { total: 0, count: 0 };
      nicheScores[niche].total += (app.match_score || 0);
      nicheScores[niche].count++;
    }
    const bestNiches = Object.entries(nicheScores)
      .map(([niche, { total, count }]) => ({ niche, avgScore: Math.round(total / count) }))
      .sort((a, b) => b.avgScore - a.avgScore)
      .slice(0, 5);

    // Recommended influencer size
    const followerBuckets: Record<string, number> = { 'Nano (1-10K)': 0, 'Micro (10-50K)': 0, 'Mid (50-500K)': 0, 'Macro (500K+)': 0 };
    for (const app of (apps || [])) {
      const fc = (app.influencer_profiles as any)?.follower_count || 0;
      if (fc < 10000) followerBuckets['Nano (1-10K)']!++;
      else if (fc < 50000) followerBuckets['Micro (10-50K)']!++;
      else if (fc < 500000) followerBuckets['Mid (50-500K)']!++;
      else followerBuckets['Macro (500K+)']!++;
    }
    const recommendedSize = Object.entries(followerBuckets).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    // Top performers (high rating + completed)
    const topPerformers = (apps || [])
      .filter((app: any) => {
        const contract = Array.isArray(app.contracts) ? app.contracts[0] : app.contracts;
        return contract?.rating >= 4.5 && contract?.status === 'completed';
      })
      .map((app: any) => ({
        influencerId: (app.influencer_profiles as any)?.user_id,
        handle: (app.influencer_profiles as any)?.instagram_handle || 'N/A',
        niche: (app.influencer_profiles as any)?.niche || 'N/A',
        followerCount: (app.influencer_profiles as any)?.follower_count || 0,
        rating: (Array.isArray(app.contracts) ? app.contracts[0] : app.contracts)?.rating || 0,
        avatarUrl: (app.influencer_profiles as any)?.avatar_url,
      }))
      .slice(0, 10);

    const result = { bestNiches, recommendedSize, topPerformers };
    setCache(cacheKey, result);
    return result;
  },
};

// ─── Influencer Analytics ───────────────────────────────────────────────────
export const influencerAnalytics = {

  async getOverview(influencerId: string) {
    const cacheKey = `inf_overview_${influencerId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Get influencer profile ID
    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', influencerId)
      .single();
    const profileId = profile?.id;
    if (!profileId) return { totalEarned: 0, thisMonth: 0, lastMonth: 0, applicationsSubmitted: 0, acceptedRate: 0, avgMatchScore: null, topNiches: [], upcomingPayouts: [] };

    // Total earned
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount, platform_fee, created_at, contracts!inner(influencer_id)')
      .eq('contracts.influencer_id', profileId)
      .eq('status', 'released');

    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString();

    let totalEarned = 0, thisMonth = 0, lastMonth = 0;
    for (const p of (payments || [])) {
      const net = (p.amount || 0) - (p.platform_fee || 0);
      totalEarned += net;
      if (p.created_at >= thisMonthStart) thisMonth += net;
      if (p.created_at >= lastMonthStart && p.created_at <= lastMonthEnd) lastMonth += net;
    }

    // Upcoming payouts (escrowed but not released)
    const { data: pendingPayments } = await supabaseAdmin
      .from('payments')
      .select('amount, platform_fee, created_at, contracts!inner(influencer_id, campaigns(title))')
      .eq('contracts.influencer_id', profileId)
      .eq('status', 'escrowed');
    const upcomingPayouts = (pendingPayments || []).map((p: any) => ({
      amount: (p.amount || 0) - (p.platform_fee || 0),
      campaign: (p.contracts as any)?.campaigns?.title || 'N/A',
      date: p.created_at,
    }));

    // Application stats
    const { count: totalApps } = await supabaseAdmin
      .from('applications')
      .select('*', { count: 'exact', head: true })
      .eq('influencer_id', profileId);

    const { count: acceptedApps } = await supabaseAdmin
      .from('applications')
      .select('*', { count: 'exact', head: true })
      .eq('influencer_id', profileId)
      .in('status', ['accepted', 'completed']);

    const acceptedRate = totalApps ? ((acceptedApps || 0) / totalApps * 100).toFixed(1) : '0';

    // Average match score
    const { data: matchApps } = await supabaseAdmin
      .from('applications')
      .select('match_score')
      .eq('influencer_id', profileId)
      .not('match_score', 'is', null);
    const avgMatchScore = matchApps && matchApps.length > 0
      ? parseFloat((matchApps.reduce((s: number, a: any) => s + (a.match_score || 0), 0) / matchApps.length).toFixed(1))
      : null;

    // Most in-demand niches (from campaigns the influencer was matched to)
    const { data: matchedCampaigns } = await supabaseAdmin
      .from('applications')
      .select('campaigns(niche)')
      .eq('influencer_id', profileId);
    const nicheCounts: Record<string, number> = {};
    for (const mc of (matchedCampaigns || [])) {
      const n = (mc.campaigns as any)?.niche || 'Other';
      nicheCounts[n] = (nicheCounts[n] || 0) + 1;
    }
    const topNiches = Object.entries(nicheCounts)
      .map(([niche, count]) => ({ niche, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const result = {
      totalEarned,
      thisMonth,
      lastMonth,
      applicationsSubmitted: totalApps || 0,
      acceptedRate: parseFloat(acceptedRate),
      avgMatchScore,
      topNiches,
      upcomingPayouts,
    };

    setCache(cacheKey, result);
    return result;
  },

  async getEarningsBreakdown(influencerId: string) {
    const cacheKey = `inf_earnings_${influencerId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', influencerId)
      .single();
    if (!profile) return [];

    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount, platform_fee, created_at, contracts!inner(influencer_id, campaigns(title))')
      .eq('contracts.influencer_id', profile.id)
      .eq('status', 'released')
      .order('created_at', { ascending: true });

    // Group by month
    const monthly: Record<string, number> = {};
    for (const p of (payments || [])) {
      const month = new Date(p.created_at).toISOString().substring(0, 7);
      const net = (p.amount || 0) - (p.platform_fee || 0);
      monthly[month] = (monthly[month] || 0) + net;
    }

    const result = Object.entries(monthly).map(([month, amount]) => ({ month, amount }));
    setCache(cacheKey, result);
    return result;
  },

  async getCampaignHistory(influencerId: string) {
    const cacheKey = `inf_history_${influencerId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', influencerId)
      .single();
    if (!profile) return [];

    const { data } = await supabaseAdmin
      .from('applications')
      .select(`
        id, proposed_rate, status, created_at,
        campaigns ( title, platform, brand_id, brand_profiles(company_name) ),
        contracts ( status, rating, brand_signature_date, influencer_signature_date )
      `)
      .eq('influencer_id', profile.id)
      .in('status', ['accepted', 'completed'])
      .order('created_at', { ascending: false });

    const result = (data || []).map((app: any) => ({
      id: app.id,
      campaignTitle: (app.campaigns as any)?.title || 'Unknown',
      brandName: (app.campaigns as any)?.brand_profiles?.company_name || 'Unknown Brand',
      platform: (app.campaigns as any)?.platform || 'N/A',
      rate: app.proposed_rate || 0,
      rating: (Array.isArray(app.contracts) ? app.contracts[0] : app.contracts)?.rating || null,
      status: app.status,
      date: app.created_at,
    }));

    setCache(cacheKey, result);
    return result;
  },

  async getBenchmarks(influencerId: string) {
    const cacheKey = `inf_benchmarks_${influencerId}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Check Pro subscription
    const { data: sub } = await supabaseAdmin
      .from('subscriptions')
      .select('plan_id, status')
      .eq('user_id', influencerId)
      .single();

    if (!sub || sub.plan_id !== 'pro' || sub.status !== 'active') {
      throw createAppError('Benchmarking is a Pro-only feature', 403);
    }

    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*')
      .eq('user_id', influencerId)
      .single();
    if (!profile) throw createAppError('Profile not found', 404);

    // Get niche averages
    const { data: nicheProfiles } = await supabaseAdmin
      .from('influencer_profiles')
      .select('engagement_rate, price_range_min, price_range_max, follower_count')
      .eq('niche', profile.niche);

    const nicheAvgEngagement = nicheProfiles && nicheProfiles.length > 0
      ? nicheProfiles.reduce((s: number, p: any) => s + (p.engagement_rate || 0), 0) / nicheProfiles.length
      : 0;

    const nicheAvgPriceMin = nicheProfiles && nicheProfiles.length > 0
      ? nicheProfiles.reduce((s: number, p: any) => s + (p.price_range_min || 0), 0) / nicheProfiles.length
      : 0;

    const nicheAvgPriceMax = nicheProfiles && nicheProfiles.length > 0
      ? nicheProfiles.reduce((s: number, p: any) => s + (p.price_range_max || 0), 0) / nicheProfiles.length
      : 0;

    // Profile completeness
    const fields = ['instagram_handle', 'tiktok_handle', 'youtube_handle', 'bio', 'niche', 'avatar_url', 'portfolio_url'];
    const filledFields = fields.filter(f => !!(profile as any)[f]).length;
    const completeness = Math.round((filledFields / fields.length) * 100);

    // AI tips
    const tips: string[] = [];
    if (!profile.youtube_handle) tips.push('Complete your YouTube handle to get ~23% more campaign matches');
    if (!profile.portfolio_url) tips.push('Add a portfolio URL to showcase your best work');
    if (!profile.bio || profile.bio.length < 50) tips.push('Write a longer bio (50+ chars) to improve match quality');
    if (completeness < 80) tips.push(`Your profile is ${completeness}% complete — fill in missing details to rank higher`);

    const result = {
      yourEngagementRate: profile.engagement_rate || 0,
      nicheAvgEngagementRate: parseFloat(nicheAvgEngagement.toFixed(2)),
      yourPriceRange: { min: profile.price_range_min || 0, max: profile.price_range_max || 0 },
      nicheAvgPriceRange: { min: Math.round(nicheAvgPriceMin), max: Math.round(nicheAvgPriceMax) },
      profileCompleteness: completeness,
      tips,
      niche: profile.niche,
      totalInNiche: nicheProfiles?.length || 0,
    };

    setCache(cacheKey, result);
    return result;
  },

  async exportEarningsCSV(influencerId: string): Promise<string> {
    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', influencerId)
      .single();
    if (!profile) throw createAppError('Profile not found', 404);

    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount, platform_fee, created_at, status, contracts!inner(influencer_id, contract_number, campaigns(title))')
      .eq('contracts.influencer_id', profile.id)
      .eq('status', 'released')
      .order('created_at', { ascending: false });

    let csv = 'Date,Campaign,Contract,Gross Amount,Platform Fee,Net Amount\n';
    for (const p of (payments || [])) {
      const date = new Date(p.created_at).toLocaleDateString();
      const campaign = (p.contracts as any)?.campaigns?.title || 'N/A';
      const contractNum = (p.contracts as any)?.contract_number || 'N/A';
      const net = (p.amount || 0) - (p.platform_fee || 0);
      csv += `${date},"${campaign}","${contractNum}",${p.amount},${p.platform_fee},${net}\n`;
    }

    return csv;
  },
};

// ─── Admin Analytics ────────────────────────────────────────────────────────
export const adminAnalytics = {

  async getOverview() {
    const cacheKey = 'admin_overview';
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Total GMV (all released payments)
    const { data: allPayments } = await supabaseAdmin
      .from('payments')
      .select('amount, platform_fee, created_at')
      .eq('status', 'released');

    const totalGMV = (allPayments || []).reduce((s: number, p: any) => s + (p.amount || 0), 0);
    const platformRevenue = (allPayments || []).reduce((s: number, p: any) => s + (p.platform_fee || 0), 0);

    // Subscription revenue
    const { count: activeSubscriptions } = await supabaseAdmin
      .from('subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active');

    // User counts
    const { count: totalBrands } = await supabaseAdmin
      .from('brand_profiles')
      .select('*', { count: 'exact', head: true });

    const { count: totalInfluencers } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*', { count: 'exact', head: true });

    // New signups last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { count: newSignups } = await supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', thirtyDaysAgo);

    // Total campaigns
    const { count: totalCampaigns } = await supabaseAdmin
      .from('campaigns')
      .select('*', { count: 'exact', head: true });

    // Campaigns created last 30 days
    const { count: recentCampaigns } = await supabaseAdmin
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', thirtyDaysAgo);

    // Match score distribution
    const { data: matchData } = await supabaseAdmin
      .from('applications')
      .select('match_score')
      .not('match_score', 'is', null);

    const histogram: Record<string, number> = { '0-20': 0, '21-40': 0, '41-60': 0, '61-80': 0, '81-100': 0 };
    for (const app of (matchData || [])) {
      const score = app.match_score || 0;
      if (score <= 20) histogram['0-20']!++;
      else if (score <= 40) histogram['21-40']!++;
      else if (score <= 60) histogram['41-60']!++;
      else if (score <= 80) histogram['61-80']!++;
      else histogram['81-100']!++;
    }

    // Signups by week (last 8 weeks)
    const signupsByWeek: { week: string; count: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(Date.now() - (i + 1) * 7 * 24 * 60 * 60 * 1000).toISOString();
      const weekEnd = new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000).toISOString();
      const { count } = await supabaseAdmin
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekStart)
        .lt('created_at', weekEnd);
      signupsByWeek.push({ week: weekStart.substring(0, 10), count: count || 0 });
    }

    // MAU — users who logged in within last 30 days (using auth.users last_sign_in_at)
    const { count: mauCount } = await supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_login_at', thirtyDaysAgo);

    // Geographic breakdown
    const { data: geoData } = await supabaseAdmin
      .from('profiles')
      .select('country')
      .not('country', 'is', null);
    const geoCounts: Record<string, number> = {};
    for (const u of (geoData || [])) {
      const country = u.country || 'Unknown';
      geoCounts[country] = (geoCounts[country] || 0) + 1;
    }
    const geographicBreakdown = Object.entries(geoCounts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    const result = {
      totalGMV,
      platformRevenue,
      activeSubscriptions: activeSubscriptions || 0,
      totalBrands: totalBrands || 0,
      totalInfluencers: totalInfluencers || 0,
      totalUsers: (totalBrands || 0) + (totalInfluencers || 0),
      mau: mauCount || 0,
      newSignups30d: newSignups || 0,
      totalCampaigns: totalCampaigns || 0,
      recentCampaigns30d: recentCampaigns || 0,
      matchScoreDistribution: histogram,
      signupsByWeek,
      geographicBreakdown,
    };

    setCache(cacheKey, result);
    return result;
  },
};
