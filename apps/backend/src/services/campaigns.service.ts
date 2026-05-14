import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export interface CampaignFilterOptions {
  page: number;
  limit: number;
  search?: string;
  platform?: string;
  niche?: string[];
  minBudget?: number;
  maxBudget?: number;
  contentType?: string;
  location?: string[];
  sort?: 'newest' | 'budget_high' | 'deadline' | 'match_score';
  status?: string;
}

type CampaignRecord = Record<string, any>;

function toTitleCase(value: string): string {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizePlatformValue(input: unknown): string | undefined {
  const values = (Array.isArray(input) ? input : [input])
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean);

  if (values.length === 0) return undefined;
  if (values.includes('both')) return 'both';
  if (values.length > 1) return 'both';
  if (['instagram', 'tiktok', 'youtube'].includes(values[0] || '')) return values[0];
  return undefined;
}

function normalizeContentTypeValue(input: unknown): string | undefined {
  const values = (Array.isArray(input) ? input : [input])
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean);

  if (values.length === 0) return undefined;

  const mapped = values.map((value) => {
    switch (value) {
      case 'posts':
        return 'post';
      case 'reels':
        return 'reel';
      case 'stories':
        return 'story';
      case 'shorts':
      case 'videos':
      case 'live':
        return 'video';
      default:
        return value;
    }
  });

  const first = mapped[0];
  return ['post', 'reel', 'story', 'video', 'ugc', 'mixed'].includes(first || '') ? first : undefined;
}

function toStringList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }

  if (typeof input === 'string') {
    return input
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function joinStringList(input: unknown): string | null {
  const values = toStringList(input);
  return values.length > 0 ? values.join('\n') : null;
}

function toJsonArray(input: unknown): string[] {
  return toStringList(input);
}

function normalizeCampaignOutput(campaign: CampaignRecord): CampaignRecord {
  const brandProfile = Array.isArray(campaign.brand_profiles)
    ? campaign.brand_profiles[0]
    : campaign.brand_profiles;
  const deliverables = Array.isArray(campaign.deliverables) ? campaign.deliverables : [];
  const contentTypes = deliverables.length > 0
    ? deliverables.map((item) => String(item))
    : campaign.content_type
      ? [toTitleCase(String(campaign.content_type))]
      : [];
  const goals = toStringList(campaign.goals);
  const requirements = toStringList(campaign.requirements);
  const dosAndDonts = toStringList(campaign.dos_and_donts);

  return {
    ...campaign,
    brand_profiles: brandProfile || null,
    budget_min: Number(campaign.budget_min) || 0,
    budget_max: Number(campaign.budget_max) || 0,
    platforms: campaign.platform ? [toTitleCase(String(campaign.platform))] : [],
    platform: campaign.platform || null,
    content_types: contentTypes,
    requirements,
    goals,
    dos_and_donts: dosAndDonts,
    deliverables,
    campaign_start: campaign.start_date || null,
    campaign_end: campaign.end_date || null,
    ai_brief: campaign.ai_brief_summary || null,
    _count: {
      campaign_applications: campaign.applications_count || 0,
    },
  };
}

async function getBrandProfileId(userId: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('brand_profiles')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw createAppError('Brand profile not found', 404);
  }

  return data.id;
}

function normalizeCampaignMutationInput(input: Record<string, any>): Record<string, any> {
  const payload: Record<string, any> = {};

  if ('title' in input) payload.title = input.title;
  if ('description' in input) payload.description = input.description;
  if ('niche_targets' in input) payload.niche_targets = toJsonArray(input.niche_targets);
  if ('target_countries' in input) payload.target_countries = toJsonArray(input.target_countries);
  if ('budget_min' in input) payload.budget_min = Number(input.budget_min) || 0;
  if ('budget_max' in input) payload.budget_max = Number(input.budget_max) || 0;
  if ('application_deadline' in input) payload.application_deadline = input.application_deadline;
  if ('campaign_start' in input) payload.start_date = input.campaign_start;
  if ('campaign_end' in input) payload.end_date = input.campaign_end;
  if ('status' in input) payload.status = input.status;
  if ('deliverables' in input) payload.deliverables = toJsonArray(input.deliverables);
  if ('ai_brief' in input) payload.ai_brief_summary = input.ai_brief;

  const platform = normalizePlatformValue(input.platforms ?? input.platform);
  if (platform) payload.platform = platform;

  const contentType = normalizeContentTypeValue(input.content_types ?? input.content_type);
  if (contentType) payload.content_type = contentType;

  const goals = joinStringList(input.goals);
  if (goals !== null) payload.goals = goals;

  const requirements = joinStringList(input.requirements);
  if (requirements !== null) payload.requirements = requirements;

  const dosAndDonts = joinStringList(input.dos_and_donts);
  if (dosAndDonts !== null) payload.dos_and_donts = dosAndDonts;

  if ('influencer_count' in input) {
    payload.influencer_count_needed = Number(input.influencer_count) || 1;
  }

  if ('influencer_sizes' in input || 'influencer_size' in input) {
    const sizeValue = toStringList(input.influencer_sizes ?? input.influencer_size)[0]?.toLowerCase() || '';
    if (sizeValue.includes('nano')) payload.influencer_size = 'nano';
    else if (sizeValue.includes('micro')) payload.influencer_size = 'micro';
    else if (sizeValue.includes('mid')) payload.influencer_size = 'mid';
    else if (sizeValue.includes('macro')) payload.influencer_size = 'macro';
  }

  const ageMin = input.audience_age_min;
  const ageMax = input.audience_age_max;
  if (ageMin || ageMax) {
    payload.target_age_range = {
      min: Number(ageMin) || 0,
      max: Number(ageMax) || 0,
    };
  }

  return payload;
}

export const campaignsService = {
  async listCampaigns(userId: string | undefined, userRole: string | undefined, filters: CampaignFilterOptions) {
    let query = supabaseAdmin
      .from('campaigns')
      .select('*, brand_profiles(company_name, logo_url)', { count: 'exact' });

    if (userRole === 'brand' && userId) {
      const brandProfileId = await getBrandProfileId(userId);
      query = query.eq('brand_id', brandProfileId);
    }

    if (userRole === 'influencer' || !userRole) {
      query = query.eq('status', 'active');
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.search) {
      query = query.textSearch('fts', filters.search, { type: 'websearch' });
    }

    const platform = normalizePlatformValue(filters.platform);
    if (platform) query = query.eq('platform', platform);

    const contentType = normalizeContentTypeValue(filters.contentType);
    if (contentType) query = query.eq('content_type', contentType);

    if (filters.minBudget) query = query.gte('budget_max', filters.minBudget);
    if (filters.maxBudget) query = query.lte('budget_min', filters.maxBudget);
    if (filters.niche && filters.niche.length > 0) query = query.contains('niche_targets', filters.niche);
    if (filters.location && filters.location.length > 0) query = query.contains('target_countries', filters.location);

    switch (filters.sort) {
      case 'budget_high':
        query = query.order('budget_max', { ascending: false });
        break;
      case 'deadline':
        query = query.order('application_deadline', { ascending: true });
        break;
      case 'match_score':
      case 'newest':
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    const from = (filters.page - 1) * filters.limit;
    const to = from + filters.limit - 1;

    const { data, count, error } = await query.range(from, to);

    if (error) {
      logger.error('Failed to fetch campaigns', { error });
      throw createAppError('Failed to fetch campaigns', 500);
    }

    let mapped: CampaignRecord[];
    if (filters.sort === 'match_score' && userId) {
      try {
        const { data: infProfile } = await supabaseAdmin
          .from('influencer_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();
        const { matchingService } = await import('./ai/matching.service');

        mapped = await Promise.all((data || []).map(async (campaign: CampaignRecord) => {
          let score: number | null = null;
          if (infProfile) {
            try {
              const res = await matchingService.calculateMatchScore(infProfile.id, campaign.id);
              score = res.score;
            } catch {
              score = 80;
            }
          }

          return normalizeCampaignOutput({ ...campaign, match_score: score });
        }));

        mapped.sort((a, b) => (Number(b.match_score) || 0) - (Number(a.match_score) || 0));
      } catch {
        mapped = (data || []).map((campaign: CampaignRecord) =>
          normalizeCampaignOutput({ ...campaign, match_score: null }),
        );
      }
    } else {
      mapped = (data || []).map((campaign: CampaignRecord) =>
        normalizeCampaignOutput({ ...campaign, match_score: null }),
      );
    }

    return {
      data: mapped,
      meta: {
        page: filters.page,
        total: count || 0,
        hasMore: count ? from + filters.limit < count : false,
      },
    };
  },

  async getCampaignById(id: string) {
    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .select('*, brand_profiles(*)')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw createAppError('Campaign not found', 404);
    }

    return normalizeCampaignOutput(data);
  },

  async saveCampaign(userId: string, campaignId: string) {
    const { data: profile } = await supabaseAdmin.from('influencer_profiles').select('id').eq('user_id', userId).single();
    if (!profile) throw createAppError('Influencer profile not found', 404);

    const { error } = await supabaseAdmin
      .from('saved_campaigns')
      .insert({ influencer_id: profile.id, campaign_id: campaignId });

    if (error && error.code !== '23505') throw createAppError('Failed to save campaign', 500);
    return { success: true };
  },

  async unsaveCampaign(userId: string, campaignId: string) {
    const { data: profile } = await supabaseAdmin.from('influencer_profiles').select('id').eq('user_id', userId).single();
    if (!profile) return { success: true };

    const { error } = await supabaseAdmin
      .from('saved_campaigns')
      .delete()
      .eq('influencer_id', profile.id)
      .eq('campaign_id', campaignId);

    if (error) throw createAppError('Failed to unsave campaign', 500);
    return { success: true };
  },

  async getSavedCampaigns(userId: string, page: number, limit: number) {
    const { data: profile } = await supabaseAdmin.from('influencer_profiles').select('id').eq('user_id', userId).single();
    if (!profile) return { data: [], meta: { page, total: 0, hasMore: false } };

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await supabaseAdmin
      .from('saved_campaigns')
      .select('campaign_id, campaigns(*, brand_profiles(company_name, logo_url))', { count: 'exact' })
      .eq('influencer_id', profile.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw createAppError('Failed to fetch saved campaigns', 500);

    return {
      data: (data || []).map((row: CampaignRecord) => normalizeCampaignOutput(row.campaigns || {})),
      meta: {
        page,
        total: count || 0,
        hasMore: count ? from + limit < count : false,
      },
    };
  },

  async createCampaign(userId: string, campaignData: Record<string, any>) {
    const brandProfileId = await getBrandProfileId(userId);
    const payload = normalizeCampaignMutationInput(campaignData);

    if (!payload.platform || !payload.content_type) {
      throw createAppError('Campaign platform and content type are required', 400);
    }

    if (!payload.start_date || !payload.end_date || !payload.application_deadline) {
      throw createAppError('Campaign timeline is incomplete', 400);
    }

    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .insert({
        ...payload,
        brand_id: brandProfileId,
        status: payload.status || 'draft',
      })
      .select('*, brand_profiles(*)')
      .single();

    if (error) {
      logger.error('Create campaign error', { error });
      throw createAppError('Failed to create campaign', 500);
    }

    return normalizeCampaignOutput(data);
  },

  async updateCampaign(userId: string, campaignId: string, updates: Record<string, any>) {
    const brandProfileId = await getBrandProfileId(userId);
    const payload = normalizeCampaignMutationInput(updates);

    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .update(payload)
      .eq('id', campaignId)
      .eq('brand_id', brandProfileId)
      .select('*, brand_profiles(*)')
      .single();

    if (error) {
      logger.error('Update campaign error', { error });
      throw createAppError('Failed to update campaign or unauthorized', 400);
    }

    return normalizeCampaignOutput(data);
  },

  async deleteCampaign(userId: string, campaignId: string) {
    const brandProfileId = await getBrandProfileId(userId);

    const { data: campaign, error: fetchError } = await supabaseAdmin
      .from('campaigns')
      .select('id')
      .eq('id', campaignId)
      .eq('brand_id', brandProfileId)
      .single();

    if (fetchError || !campaign) throw createAppError('Campaign not found or unauthorized', 404);

    const { error } = await supabaseAdmin
      .from('campaigns')
      .delete()
      .eq('id', campaignId);

    if (error) throw createAppError('Failed to delete campaign', 500);
    return { success: true };
  },

  async updateCampaignStatus(userId: string, campaignId: string, status: string) {
    const brandProfileId = await getBrandProfileId(userId);

    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .update({ status })
      .eq('id', campaignId)
      .eq('brand_id', brandProfileId)
      .select('*, brand_profiles(*)')
      .single();

    if (error) throw createAppError('Failed to update status', 400);
    return normalizeCampaignOutput(data);
  },
};
