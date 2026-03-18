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
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    if (!profile) {
      res.status(404).json({ success: false, error: 'Profile not found' });
      return;
    }

    res.json({ success: true, data: profile });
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

    const { data: profile, error } = await supabaseAdmin
      .from('brand_profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data: profile });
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

    // 1. Get active campaigns count
    const { count: activeCampaignsCount, error: countError } = await supabaseAdmin
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', userId)
      .eq('status', 'active');
    
    if (countError) throw countError;

    // 2. Get total applications count for this brand's campaigns
    const { count: totalApplicationsCount, error: appCountError } = await supabaseAdmin
      .from('campaign_applications')
      .select('id, campaigns!inner(brand_id)', { count: 'exact', head: true })
      .eq('campaigns.brand_id', userId);
      
    if (appCountError) throw appCountError;

    // 3. Get pending applications count
    const { count: pendingApplicationsCount, error: pendingAppError } = await supabaseAdmin
      .from('campaign_applications')
      .select('id, campaigns!inner(brand_id)', { count: 'exact', head: true })
      .eq('campaigns.brand_id', userId)
      .eq('status', 'pending');
      
    if (pendingAppError) throw pendingAppError;
    
    // 4. Get total spent based on completed applications and their proposed rates
    const { data: completedApps, error: spentError } = await supabaseAdmin
      .from('campaign_applications')
      .select('proposed_rate, campaigns!inner(brand_id)')
      .eq('campaigns.brand_id', userId)
      .eq('status', 'completed');
      
    if (spentError) throw spentError;
    
    const totalSpent = completedApps.reduce((sum, app) => sum + (Number(app.proposed_rate) || 0), 0);

    // 5. Get recent active campaigns for the dashboard list
    const { data: recentCampaigns, error: recentError } = await supabaseAdmin
      .from('campaigns')
      .select(`
        *,
        _count:campaign_applications(count)
      `)
      .eq('brand_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentError) throw recentError;

    // 6. Get recent pending applications for review
    const { data: recentApplications, error: recentAppsError } = await supabaseAdmin
      .from('campaign_applications')
      .select(`
        *,
        campaigns!inner(title),
        influencer_profiles!inner(first_name, last_name, instagram_handle, tiktok_handle, avatar_url)
      `)
      .eq('campaigns.brand_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentAppsError) throw recentAppsError;

    res.json({
      success: true,
      data: {
        stats: {
          activeCampaigns: activeCampaignsCount || 0,
          totalApplications: totalApplicationsCount || 0,
          pendingReviews: pendingApplicationsCount || 0,
          totalSpent: totalSpent,
        },
        recentCampaigns,
        recentApplications,
      },
    });
  } catch (error) {
    next(error);
  }
};
