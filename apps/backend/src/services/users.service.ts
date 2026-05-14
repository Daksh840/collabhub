/**
 * Users service — business logic for user profiles and roles.
 */

import { supabaseAdmin } from '../config/supabase';
import { UserRole } from '@collab-hub/shared-types';
import { createAppError } from '../middleware/errorHandler';

type ProfileRecord = Record<string, any>;

function splitFullName(fullName: string | null | undefined): { first_name: string; last_name: string } {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' '),
  };
}

function getFollowerCount(profile: ProfileRecord): number {
  return Number(profile.instagram_followers || 0)
    + Number(profile.tiktok_followers || 0)
    + Number(profile.youtube_subscribers || 0);
}

function getEngagementRate(profile: ProfileRecord): number {
  const values = [
    Number(profile.instagram_engagement_rate || 0),
    Number(profile.tiktok_engagement_rate || 0),
  ].filter((value) => value > 0);

  if (values.length === 0) return 0;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
}

function normalizeBaseProfile(profile: ProfileRecord, roleProfile: ProfileRecord | null = null): ProfileRecord {
  const name = splitFullName(profile.full_name);

  return {
    ...profile,
    ...name,
    roleProfile,
  };
}

function normalizeInfluencerProfile(profile: ProfileRecord): ProfileRecord {
  const baseProfile = Array.isArray(profile.profiles) ? profile.profiles[0] : profile.profiles;
  const name = splitFullName(baseProfile?.full_name);

  return {
    ...profile,
    ...name,
    full_name: baseProfile?.full_name || null,
    avatar_url: baseProfile?.avatar_url || null,
    country: baseProfile?.country || null,
    city: baseProfile?.city || null,
    follower_count: getFollowerCount(profile),
    engagement_rate: getEngagementRate(profile),
    price_range_min: Number(profile.price_per_story || profile.price_per_post || 0),
    price_range_max: Number(profile.price_per_reel || profile.price_per_post || profile.price_per_story || 0),
    portfolio_images: Array.isArray(profile.portfolio_urls) ? profile.portfolio_urls : [],
  };
}

function normalizeBrandProfile(profile: ProfileRecord): ProfileRecord {
  const baseProfile = Array.isArray(profile.profiles) ? profile.profiles[0] : profile.profiles;

  return {
    ...profile,
    full_name: baseProfile?.full_name || null,
    avatar_url: baseProfile?.avatar_url || null,
    country: baseProfile?.country || null,
    city: baseProfile?.city || null,
    website: profile.website_url || null,
    subscription_plan: profile.subscription_tier || null,
  };
}

async function getBaseProfile(userId: string): Promise<ProfileRecord> {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw createAppError('User profile not found', 404);
  }

  return data;
}

async function getRoleProfile(userId: string, role: string): Promise<ProfileRecord | null> {
  if (role === UserRole.INFLUENCER) {
    const { data } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    return data || null;
  }

  if (role === UserRole.BRAND) {
    const { data } = await supabaseAdmin
      .from('brand_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    return data || null;
  }

  return null;
}

export const usersService = {
  async getCurrentUser(userId: string) {
    const profile = await getBaseProfile(userId);
    const roleProfile = await getRoleProfile(userId, profile.role);
    return normalizeBaseProfile(profile, roleProfile);
  },

  async updateProfile(userId: string, updateData: ProfileRecord) {
    const profile = await getBaseProfile(userId);

    const baseProfileUpdates: ProfileRecord = {};
    const roleProfileUpdates: ProfileRecord = {};

    if ('full_name' in updateData) baseProfileUpdates.full_name = updateData.full_name;
    if ('avatar_url' in updateData) baseProfileUpdates.avatar_url = updateData.avatar_url;
    if ('phone' in updateData) baseProfileUpdates.phone = updateData.phone;
    if ('country' in updateData) baseProfileUpdates.country = updateData.country;
    if ('city' in updateData) baseProfileUpdates.city = updateData.city;
    if ('timezone' in updateData) baseProfileUpdates.timezone = updateData.timezone;
    if ('onboarding_completed' in updateData) baseProfileUpdates.onboarding_completed = !!updateData.onboarding_completed;
    if ('is_verified' in updateData) baseProfileUpdates.is_verified = !!updateData.is_verified;
    if ('is_active' in updateData) baseProfileUpdates.is_active = !!updateData.is_active;

    if (Object.keys(baseProfileUpdates).length > 0) {
      const { error } = await supabaseAdmin
        .from('profiles')
        .update(baseProfileUpdates)
        .eq('id', userId);

      if (error) {
        throw createAppError(`Failed to update profile: ${error.message}`, 500);
      }
    }

    if (profile.role === UserRole.BRAND && 'subscription_plan' in updateData) {
      roleProfileUpdates.subscription_tier = updateData.subscription_plan;
    }

    const portfolioImages = updateData.preferences?.portfolio_images;
    if (profile.role === UserRole.INFLUENCER && Array.isArray(portfolioImages)) {
      roleProfileUpdates.portfolio_urls = portfolioImages;
    }

    if (Object.keys(roleProfileUpdates).length > 0) {
      const tableName = profile.role === UserRole.BRAND ? 'brand_profiles' : 'influencer_profiles';
      const { error } = await supabaseAdmin
        .from(tableName)
        .update(roleProfileUpdates)
        .eq('user_id', userId);

      if (error) {
        throw createAppError(`Failed to update role profile: ${error.message}`, 500);
      }
    }

    return this.getCurrentUser(userId);
  },

  async getInfluencerProfile(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*, profiles(full_name, avatar_url, country, city)')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Influencer profile not found', 404);
    }

    return normalizeInfluencerProfile(data);
  },

  async updateInfluencerProfile(userId: string, updateData: ProfileRecord) {
    const profileUpdates: ProfileRecord = {};
    const baseUpdates: ProfileRecord = {};

    const influencerFields = [
      'bio',
      'niche',
      'instagram_handle',
      'instagram_followers',
      'instagram_engagement_rate',
      'tiktok_handle',
      'tiktok_followers',
      'tiktok_engagement_rate',
      'youtube_handle',
      'youtube_subscribers',
      'content_types',
      'languages',
      'price_per_post',
      'price_per_reel',
      'price_per_story',
      'portfolio_urls',
      'media_kit_url',
    ];

    for (const field of influencerFields) {
      if (field in updateData) {
        profileUpdates[field] = updateData[field];
      }
    }

    if ('full_name' in updateData) baseUpdates.full_name = updateData.full_name;
    if ('avatar_url' in updateData) baseUpdates.avatar_url = updateData.avatar_url;
    if ('country' in updateData) baseUpdates.country = updateData.country;
    if ('city' in updateData) baseUpdates.city = updateData.city;
    if ('phone' in updateData) baseUpdates.phone = updateData.phone;
    if ('timezone' in updateData) baseUpdates.timezone = updateData.timezone;

    if (Object.keys(baseUpdates).length > 0) {
      const { error } = await supabaseAdmin
        .from('profiles')
        .update(baseUpdates)
        .eq('id', userId);

      if (error) {
        throw createAppError(`Failed to update user profile: ${error.message}`, 500);
      }
    }

    const { error } = await supabaseAdmin
      .from('influencer_profiles')
      .update(profileUpdates)
      .eq('user_id', userId);

    if (error) {
      throw createAppError(`Failed to update influencer profile: ${error.message}`, 500);
    }

    return this.getInfluencerProfile(userId);
  },

  async getBrandProfile(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('brand_profiles')
      .select('*, profiles(full_name, avatar_url, country, city)')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Brand profile not found', 404);
    }

    return normalizeBrandProfile(data);
  },

  async updateBrandProfile(userId: string, updateData: ProfileRecord) {
    const profileUpdates: ProfileRecord = {};
    const baseUpdates: ProfileRecord = {};

    const brandFields = [
      'company_name',
      'industry',
      'website_url',
      'description',
      'logo_url',
      'subscription_tier',
      'subscription_status',
    ];

    for (const field of brandFields) {
      if (field in updateData) {
        profileUpdates[field] = updateData[field];
      }
    }

    if ('website' in updateData) profileUpdates.website_url = updateData.website;
    if ('subscription_plan' in updateData) profileUpdates.subscription_tier = updateData.subscription_plan;
    if ('full_name' in updateData) baseUpdates.full_name = updateData.full_name;
    if ('avatar_url' in updateData) baseUpdates.avatar_url = updateData.avatar_url;
    if ('country' in updateData) baseUpdates.country = updateData.country;
    if ('city' in updateData) baseUpdates.city = updateData.city;
    if ('phone' in updateData) baseUpdates.phone = updateData.phone;
    if ('timezone' in updateData) baseUpdates.timezone = updateData.timezone;

    if (Object.keys(baseUpdates).length > 0) {
      const { error } = await supabaseAdmin
        .from('profiles')
        .update(baseUpdates)
        .eq('id', userId);

      if (error) {
        throw createAppError(`Failed to update user profile: ${error.message}`, 500);
      }
    }

    const { error } = await supabaseAdmin
      .from('brand_profiles')
      .update(profileUpdates)
      .eq('user_id', userId);

    if (error) {
      throw createAppError(`Failed to update brand profile: ${error.message}`, 500);
    }

    return this.getBrandProfile(userId);
  },

  async getUserById(userId: string) {
    const profile = await getBaseProfile(userId);
    const name = splitFullName(profile.full_name);

    let roleProfile: ProfileRecord | null = null;

    if (profile.role === UserRole.INFLUENCER) {
      const { data } = await supabaseAdmin
        .from('influencer_profiles')
        .select('bio, niche, instagram_handle, tiktok_handle, youtube_handle, total_campaigns_completed, rating')
        .eq('user_id', userId)
        .single();
      roleProfile = data || null;
    } else if (profile.role === UserRole.BRAND) {
      const { data } = await supabaseAdmin
        .from('brand_profiles')
        .select('company_name, industry, website_url, logo_url, subscription_tier')
        .eq('user_id', userId)
        .single();
      roleProfile = data || null;
    }

    return {
      ...profile,
      ...name,
      profile: roleProfile,
    };
  },
};
