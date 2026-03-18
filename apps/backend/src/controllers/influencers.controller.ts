import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { z } from 'zod';
import { createAppError } from '../middleware/errorHandler';

const discoverQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
  search: z.string().optional(),
  niche: z.string().optional(),
  platform: z.string().optional(),
  minFollowers: z.coerce.number().min(0).optional(),
  maxFollowers: z.coerce.number().min(0).optional(),
  minEngagement: z.coerce.number().min(0).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  country: z.string().optional(),
  sort: z.enum(['recommended', 'engagement', 'followers', 'rating', 'price_low', 'price_high']).optional(),
});

export async function discoverInfluencers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = discoverQuerySchema.parse(req.query);

    let query = supabaseAdmin
      .from('influencer_profiles')
      .select('*', { count: 'exact' });

    // Text search across name/handle
    if (filters.search) {
      query = query.or(
        `first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,instagram_handle.ilike.%${filters.search}%,tiktok_handle.ilike.%${filters.search}%`
      );
    }

    // Filters
    if (filters.niche) {
      query = query.contains('niche', [filters.niche]);
    }
    if (filters.platform) {
      // Filter by having a handle on that platform
      const handleCol = `${filters.platform.toLowerCase()}_handle`;
      query = query.not(handleCol, 'is', null).neq(handleCol, '');
    }
    if (filters.minFollowers) {
      query = query.gte('follower_count', filters.minFollowers);
    }
    if (filters.maxFollowers) {
      query = query.lte('follower_count', filters.maxFollowers);
    }
    if (filters.minEngagement) {
      query = query.gte('engagement_rate', filters.minEngagement);
    }
    if (filters.minPrice) {
      query = query.gte('price_range_max', filters.minPrice);
    }
    if (filters.maxPrice) {
      query = query.lte('price_range_min', filters.maxPrice);
    }
    if (filters.country) {
      query = query.eq('country', filters.country);
    }

    // Sorting
    switch (filters.sort) {
      case 'engagement':
        query = query.order('engagement_rate', { ascending: false });
        break;
      case 'followers':
        query = query.order('follower_count', { ascending: false });
        break;
      case 'rating':
        query = query.order('avg_rating', { ascending: false });
        break;
      case 'price_low':
        query = query.order('price_range_min', { ascending: true });
        break;
      case 'price_high':
        query = query.order('price_range_max', { ascending: false });
        break;
      case 'recommended':
      default:
        // For recommended, sort by engagement rate as a baseline algorithm
        query = query.order('engagement_rate', { ascending: false });
        break;
    }

    const from = (filters.page - 1) * filters.limit;
    const to = from + filters.limit - 1;

    const { data, count, error } = await query.range(from, to);
    if (error) throw createAppError('Failed to fetch influencers', 500);

    res.json({
      success: true,
      data: data || [],
      meta: {
        page: filters.page,
        total: count || 0,
        hasMore: count ? from + filters.limit < count : false,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, errors: err.errors }) as any;
    }
    next(err);
  }
}

export async function getInfluencerProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) return next(new Error('Influencer ID is required'));

    const { data: profile, error } = await supabaseAdmin
      .from('influencer_profiles')
      .select(`
        *,
        reviews:influencer_reviews(
          id, rating, review_text, created_at,
          brand_profiles(company_name, logo_url)
        )
      `)
      .eq('id', id)
      .single();

    if (error || !profile) throw createAppError('Influencer not found', 404);

    // Get completed campaigns count
    const { count: campaignCount } = await supabaseAdmin
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('influencer_id', id)
      .eq('status', 'completed');

    res.json({
      success: true,
      data: {
        ...profile,
        completedCampaigns: campaignCount || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function inviteInfluencer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const brandId = (req as AuthenticatedRequest).userId!;
    const { id: influencerId } = req.params;
    const { campaignId, message } = req.body;

    if (!influencerId || !campaignId) {
      return res.status(400).json({ success: false, error: 'Influencer ID and Campaign ID are required' }) as any;
    }

    // Verify brand owns the campaign
    const { data: campaign, error: campErr } = await supabaseAdmin
      .from('campaigns')
      .select('id')
      .eq('id', campaignId)
      .eq('brand_id', brandId)
      .single();

    if (campErr || !campaign) throw createAppError('Campaign not found or unauthorized', 404);

    // Create an "invited" application entry
    const { data: invite, error } = await supabaseAdmin
      .from('applications')
      .insert({
        campaign_id: campaignId,
        influencer_id: influencerId,
        brand_id: brandId,
        status: 'invited',
        pitch_message: message || 'You have been invited to this campaign!',
        proposed_rate: 0,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw createAppError('This influencer has already been invited or applied', 409);
      throw createAppError('Failed to send invite', 500);
    }

    res.status(201).json({ success: true, data: invite });
  } catch (err) {
    next(err);
  }
}
