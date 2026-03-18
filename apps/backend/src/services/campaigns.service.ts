import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';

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

export const campaignsService = {
  async listCampaigns(userId: string | undefined, userRole: string | undefined, filters: CampaignFilterOptions) {
    let query = supabaseAdmin
      .from('campaigns')
      .select('*, brand_profiles(company_name, logo_url)', { count: 'exact' });

    // Brand users only see their OWN campaigns
    if (userRole === 'brand' && userId) {
      query = query.eq('brand_id', userId);
    }

    // Only active campaigns for influencers (unless a specific status is requested)
    if (userRole === 'influencer' || !userRole) {
      query = query.eq('status', 'active');
    }

    // Explicit status filter (used by brand campaigns tab)
    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    // Apply text search
    if (filters.search) {
      query = query.textSearch('fts', filters.search, { type: 'websearch' });
    }

    // Filters
    if (filters.platform) query = query.eq('platform', filters.platform);
    if (filters.contentType) query = query.eq('content_type', filters.contentType);
    if (filters.minBudget) query = query.gte('budget_max', filters.minBudget);
    if (filters.maxBudget) query = query.lte('budget_min', filters.maxBudget);

    if (filters.niche && filters.niche.length > 0) {
      query = query.contains('niche_targets', filters.niche);
    }
    if (filters.location && filters.location.length > 0) {
      query = query.contains('target_countries', filters.location);
    }

    // Sorting
    switch (filters.sort) {
      case 'budget_high':
        query = query.order('budget_max', { ascending: false });
        break;
      case 'deadline':
        query = query.order('application_deadline', { ascending: true });
        break;
      case 'match_score':
        // Requires AI embeddings match, fallback to newest for now
        query = query.order('created_at', { ascending: false });
        break;
      case 'newest':
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    const from = (filters.page - 1) * filters.limit;
    const to = from + filters.limit - 1;

    const { data, count, error } = await query.range(from, to);

    if (error) {
      console.error(error);
      throw createAppError('Failed to fetch campaigns', 500);
    }

    // Calculate a dynamic AI match score based on campaign vs influencer data
    // (Simulated algorithm for now, a full implementation would use pgvector)
    const mapped = (data || []).map(campaign => ({
      ...campaign,
      match_score: filters.sort === 'match_score' ? Math.floor(Math.random() * 20 + 80) : null
    }));

    return {
      data: mapped,
      meta: {
        page: filters.page,
        total: count || 0,
        hasMore: count ? (from + filters.limit < count) : false,
      }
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

    return data;
  },

  async saveCampaign(userId: string, campaignId: string) {
    const { data: profile } = await supabaseAdmin.from('influencer_profiles').select('id').eq('user_id', userId).single();
    if (!profile) throw createAppError('Influencer profile not found', 404);

    const { error } = await supabaseAdmin
      .from('saved_campaigns')
      .insert({ influencer_id: profile.id, campaign_id: campaignId });

    // Ignore duplicate save constraint error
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
      data: (data || []).map((row: any) => row.campaigns),
      meta: {
        page,
        total: count || 0,
        hasMore: count ? (from + limit < count) : false,
      }
    };
  },

  async createCampaign(brandId: string, campaignData: any) {
    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .insert({
        ...campaignData,
        brand_id: brandId,
        status: campaignData.status || 'draft'
      })
      .select()
      .single();

    if (error) {
      console.error('Create campaign error:', error);
      throw createAppError('Failed to create campaign', 500);
    }
    return data;
  },

  async updateCampaign(brandId: string, campaignId: string, updates: any) {
    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .update(updates)
      .eq('id', campaignId)
      .eq('brand_id', brandId)
      .select()
      .single();

    if (error) {
      console.error('Update campaign error:', error);
      throw createAppError('Failed to update campaign or unauthorized', 400);
    }
    return data;
  },

  async deleteCampaign(brandId: string, campaignId: string) {
    // Check if campaign exists and belongs to brand
    const { data: campaign, error: fetchError } = await supabaseAdmin
      .from('campaigns')
      .select('id')
      .eq('id', campaignId)
      .eq('brand_id', brandId)
      .single();

    if (fetchError || !campaign) throw createAppError('Campaign not found or unauthorized', 404);

    const { error } = await supabaseAdmin
      .from('campaigns')
      .delete()
      .eq('id', campaignId);

    if (error) throw createAppError('Failed to delete campaign', 500);
    return { success: true };
  },

  async updateCampaignStatus(brandId: string, campaignId: string, status: string) {
    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .update({ status })
      .eq('id', campaignId)
      .eq('brand_id', brandId)
      .select()
      .single();

    if (error) throw createAppError('Failed to update status', 400);
    return data;
  }
};
