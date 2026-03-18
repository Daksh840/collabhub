import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';

export const influencerService = {
  async getProfile(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('influencer_profiles')
      .select('*, profiles(full_name, avatar_url, country, city)')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') throw createAppError('Influencer profile not found', 404);
      throw createAppError(error.message, 500);
    }
    return data;
  },

  async updateProfile(userId: string, updates: any) {
    const { data, error } = await supabaseAdmin
      .from('influencer_profiles')
      .update(updates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw createAppError(error.message, 500);
    return data;
  },

  async getDashboard(userId: string) {
    // 1. Get stats from profile
    const profile = await this.getProfile(userId);

    // 2. Get active applications for this influencer
    const { data: applications, error: appError } = await supabaseAdmin
      .from('applications')
      .select('*, campaigns(title, brand_id)')
      .eq('influencer_id', profile.id)
      .in('status', ['pending', 'shortlisted', 'active'])
      .order('updated_at', { ascending: false })
      .limit(5);

    if (appError && appError.code !== '42P01') {
       console.error('Error fetching applications:', appError);
    }

    // 3. Get recommended "Campaigns for you" (basic match for now, AI match later)
    // For now, let's just get the newest active campaigns
    const { data: recommended, error: recError } = await supabaseAdmin
      .from('campaigns')
      .select('id, title, brand_id, platform, content_type, budget_min, budget_max, currency, application_deadline, brand_profiles(company_name, logo_url)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(5);
      
    if (recError) {
      console.error('Error fetching recommended campaigns:', recError);
    }

    return {
      stats: {
        totalEarnings: profile.total_earnings || 0,
        campaignsCompleted: profile.total_campaigns_completed || 0,
        profileViews: profile.profile_views || 0,
        avgRating: profile.rating || 0,
      },
      applications: applications || [],
      recommendedCampaigns: recommended || [],
    };
  }
};
