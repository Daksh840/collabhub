import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { z } from 'zod';

const updateProfileSchema = z.object({
  company_name: z.string().min(2).optional(),
  website: z.string().url().optional(),
  industry: z.string().optional(),
  description: z.string().optional(),
  target_audience: z.array(z.string()).optional(),
});

export const getProfile = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.userId!;

    const { data: profile, error } = await supabaseAdmin
      .from('brand_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    if (!profile) {
      res.status(404).json({ success: false, error: 'Profile not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        ...profile,
        website: profile.website_url,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.userId!;
    const updates = updateProfileSchema.parse(req.body);
    const dbUpdates = {
      company_name: updates.company_name,
      website_url: updates.website,
      industry: updates.industry,
      description: updates.description,
    };

    const { data: profile, error } = await supabaseAdmin
      .from('brand_profiles')
      .update(dbUpdates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: {
        ...profile,
        website: profile.website_url,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, errors: error.errors });
      return;
    }
    next(error);
  }
};

export const getDashboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.userId!;
    const { data: brandProfile, error: brandError } = await supabaseAdmin
      .from('brand_profiles')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (brandError || !brandProfile) {
      res.status(404).json({ success: false, error: 'Brand profile not found' });
      return;
    }

    const brandId = brandProfile.id;

    // 1. Get active campaigns count
    const { count: activeCampaignsCount, error: countError } = await supabaseAdmin
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', brandId)
      .eq('status', 'active');
    
    if (countError) throw countError;

    // 2. Get total applications count for this brand's campaigns
    const { count: totalApplicationsCount, error: appCountError } = await supabaseAdmin
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brandId);
      
    if (appCountError) throw appCountError;

    // 3. Get pending applications count
    const { count: pendingApplicationsCount, error: pendingAppError } = await supabaseAdmin
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brandId)
      .eq('status', 'pending');
      
    if (pendingAppError) throw pendingAppError;
    
    // 4. Get total spent based on payments already held or released
    const { data: payments, error: spentError } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('brand_id', brandId)
      .in('status', ['held', 'released']);
      
    if (spentError) throw spentError;
    
    const totalSpent = (payments || []).reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

    // 5. Get recent active campaigns for the dashboard list
    const { data: recentCampaigns, error: recentError } = await supabaseAdmin
      .from('campaigns')
      .select('*')
      .eq('brand_id', brandId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentError) throw recentError;

    // 6. Get recent pending applications for review
    const { data: recentApplications, error: recentAppsError } = await supabaseAdmin
      .from('applications')
      .select(`
        *,
        campaigns!inner(title),
        influencer_profiles!inner(
          id,
          instagram_handle,
          tiktok_handle,
          youtube_handle,
          profiles!inner(full_name, avatar_url)
        )
      `)
      .eq('brand_id', brandId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentAppsError) throw recentAppsError;

    const normalizedCampaigns = (recentCampaigns || []).map((campaign) => ({
      ...campaign,
      _count: {
        campaign_applications: campaign.applications_count || 0,
      },
    }));

    const normalizedApplications = (recentApplications || []).map((application: any) => {
      const influencerProfile = Array.isArray(application.influencer_profiles)
        ? application.influencer_profiles[0]
        : application.influencer_profiles;
      const profile = Array.isArray(influencerProfile?.profiles)
        ? influencerProfile.profiles[0]
        : influencerProfile?.profiles;
      const [firstName = 'Creator', ...rest] = (profile?.full_name || '').trim().split(/\s+/);

      return {
        ...application,
        influencer_profiles: {
          ...influencerProfile,
          first_name: firstName,
          last_name: rest.join(' '),
          avatar_url: profile?.avatar_url || null,
        },
      };
    });

    res.json({
      success: true,
      data: {
        stats: {
          activeCampaigns: activeCampaignsCount || 0,
          totalApplications: totalApplicationsCount || 0,
          pendingReviews: pendingApplicationsCount || 0,
          totalSpent: totalSpent,
        },
        recentCampaigns: normalizedCampaigns,
        recentApplications: normalizedApplications,
      },
    });
  } catch (error) {
    next(error);
  }
};
