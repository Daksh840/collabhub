import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { z } from 'zod';
import { createAppError } from '../middleware/errorHandler';

function normalizeInfluencerRecord(record: any) {
  const profile = Array.isArray(record.profiles) ? record.profiles[0] : record.profiles;
  const fullName = (profile?.full_name || '').trim();
  const [firstName = 'Creator', ...rest] = fullName.split(/\s+/).filter(Boolean);

  const followerOptions = [
    Number(record.instagram_followers) || 0,
    Number(record.youtube_subscribers) || 0,
    Number(record.tiktok_followers) || 0,
  ];
  const followerCount = Math.max(...followerOptions, 0);

  const engagementCandidates = [
    Number(record.instagram_engagement_rate) || 0,
    Number(record.tiktok_engagement_rate) || 0,
  ].filter((value) => value > 0);

  const priceOptions = [
    Number(record.price_per_post) || 0,
    Number(record.price_per_reel) || 0,
    Number(record.price_per_story) || 0,
  ].filter((value) => value > 0);

  const countryBreakdown = record.audience_top_countries || {};
  const targetCountries = Array.isArray(countryBreakdown)
    ? countryBreakdown
    : Object.keys(countryBreakdown);

  return {
    ...record,
    first_name: firstName,
    last_name: rest.join(' '),
    avatar_url: profile?.avatar_url || null,
    country: profile?.country || null,
    city: profile?.city || null,
    follower_count: followerCount,
    engagement_rate: engagementCandidates.length > 0
      ? Math.max(...engagementCandidates)
      : 0,
    avg_rating: Number(record.rating) || 0,
    price_range_min: priceOptions.length > 0 ? Math.min(...priceOptions) : 0,
    price_range_max: priceOptions.length > 0 ? Math.max(...priceOptions) : 0,
    audience_demographics: {
      top_age_group: Object.keys(record.audience_age_range || {})[0] || null,
      gender_split: Object.entries(record.audience_gender_split || {})
        .map(([key, value]) => `${key}: ${value}%`)
        .join(' · '),
      top_countries: targetCountries,
      interests: record.niche || [],
    },
    target_countries: targetCountries,
  };
}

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

    const { data, error } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*, profiles!inner(full_name, avatar_url, country, city)');
    if (error) throw createAppError('Failed to fetch influencers', 500);

    let normalized = (data || []).map(normalizeInfluencerRecord);

    if (filters.search) {
      const search = filters.search.toLowerCase();
      normalized = normalized.filter((item) =>
        [item.first_name, item.last_name, item.instagram_handle, item.tiktok_handle, item.youtube_handle, item.full_name]
          .filter(Boolean)
          .some((value: string) => value.toLowerCase().includes(search))
      );
    }

    if (filters.niche) {
      normalized = normalized.filter((item) => (item.niche || []).includes(filters.niche));
    }

    if (filters.platform) {
      const platform = filters.platform.toLowerCase();
      normalized = normalized.filter((item) => {
        switch (platform) {
          case 'instagram':
            return !!item.instagram_handle;
          case 'youtube':
            return !!item.youtube_handle;
          case 'tiktok':
            return !!item.tiktok_handle;
          default:
            return true;
        }
      });
    }

    if (filters.minFollowers != null) {
      normalized = normalized.filter((item) => item.follower_count >= filters.minFollowers!);
    }
    if (filters.maxFollowers != null) {
      normalized = normalized.filter((item) => item.follower_count <= filters.maxFollowers!);
    }
    if (filters.minEngagement != null) {
      normalized = normalized.filter((item) => item.engagement_rate >= filters.minEngagement!);
    }
    if (filters.minPrice != null) {
      normalized = normalized.filter((item) => item.price_range_max >= filters.minPrice!);
    }
    if (filters.maxPrice != null) {
      normalized = normalized.filter((item) => item.price_range_min <= filters.maxPrice!);
    }
    if (filters.country) {
      normalized = normalized.filter((item) =>
        item.country === filters.country || (item.target_countries || []).includes(filters.country)
      );
    }

    switch (filters.sort) {
      case 'engagement':
        normalized.sort((a, b) => b.engagement_rate - a.engagement_rate);
        break;
      case 'followers':
        normalized.sort((a, b) => b.follower_count - a.follower_count);
        break;
      case 'rating':
        normalized.sort((a, b) => b.avg_rating - a.avg_rating);
        break;
      case 'price_low':
        normalized.sort((a, b) => a.price_range_min - b.price_range_min);
        break;
      case 'price_high':
        normalized.sort((a, b) => b.price_range_max - a.price_range_max);
        break;
      case 'recommended':
      default:
        normalized.sort((a, b) => {
          const scoreA = a.engagement_rate * 100 + a.avg_rating * 10 + a.follower_count / 1000;
          const scoreB = b.engagement_rate * 100 + b.avg_rating * 10 + b.follower_count / 1000;
          return scoreB - scoreA;
        });
        break;
    }

    const total = normalized.length;
    const from = (filters.page - 1) * filters.limit;
    const to = from + filters.limit;
    const paged = normalized.slice(from, to);

    res.json({
      success: true,
      data: paged,
      meta: {
        page: filters.page,
        total,
        hasMore: to < total,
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
        profiles!inner(full_name, avatar_url, country, city)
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

    const { data: reviewsData, error: reviewsError } = await supabaseAdmin
      .from('reviews')
      .select(`
        id,
        rating,
        comment,
        created_at,
        contracts!inner(
          brand_profiles(company_name, logo_url)
        )
      `)
      .eq('reviewee_id', profile.user_id)
      .eq('role', 'brand_reviews_influencer')
      .eq('is_public', true);

    if (reviewsError) throw createAppError('Failed to fetch influencer reviews', 500);

    const normalizedProfile = normalizeInfluencerRecord(profile);
    const reviews = (reviewsData || []).map((review: any) => ({
      id: review.id,
      rating: review.rating,
      review_text: review.comment,
      created_at: review.created_at,
      brand_profiles: Array.isArray(review.contracts?.brand_profiles)
        ? review.contracts.brand_profiles[0]
        : review.contracts?.brand_profiles,
    }));

    res.json({
      success: true,
      data: {
        ...normalizedProfile,
        reviews,
        completedCampaigns: campaignCount || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function inviteInfluencer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authUserId = (req as AuthenticatedRequest).userId!;
    const { id: influencerId } = req.params;
    const { campaignId, message } = req.body;

    if (!influencerId || !campaignId) {
      return res.status(400).json({ success: false, error: 'Influencer ID and Campaign ID are required' }) as any;
    }

    const { data: brandProfile, error: brandError } = await supabaseAdmin
      .from('brand_profiles')
      .select('id')
      .eq('user_id', authUserId)
      .single();

    if (brandError || !brandProfile) throw createAppError('Brand profile not found', 404);

    const brandId = brandProfile.id;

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
