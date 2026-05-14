import { Request, Response, NextFunction } from 'express';
import { campaignsService } from '../services/campaigns.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { z } from 'zod';

const listQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  platform: z.string().optional(),
  niche: z.union([z.string(), z.array(z.string())]).transform(v => (typeof v === 'string' ? [v] : v)).optional(),
  location: z.union([z.string(), z.array(z.string())]).transform(v => (typeof v === 'string' ? [v] : v)).optional(),
  minBudget: z.coerce.number().min(0).optional(),
  maxBudget: z.coerce.number().min(0).optional(),
  contentType: z.string().optional(),
  sort: z.enum(['newest', 'budget_high', 'deadline', 'match_score']).optional(),
  status: z.string().optional(),
});

const campaignBodySchema = z.object({
  title: z.string().min(5),
  description: z.string().min(20),
  platforms: z.array(z.string()).min(1),
  content_types: z.array(z.string()).optional(),
  niche_targets: z.array(z.string()).optional(),
  target_countries: z.array(z.string()).optional(),
  budget_min: z.number().min(0).optional(),
  budget_max: z.number().min(0).optional(),
  requirements: z.array(z.string()).optional(),
  deliverables: z.array(z.string()).optional(),
  application_deadline: z.string().optional(),
  campaign_start: z.string().optional(),
  campaign_end: z.string().optional(),
  goals: z.array(z.string()).optional(),
  dos_and_donts: z.array(z.string()).optional(),
  influencer_count: z.number().min(1).optional(),
  influencer_sizes: z.array(z.string()).optional(),
  audience_age_min: z.number().min(0).optional(),
  audience_age_max: z.number().min(0).optional(),
  ai_brief: z.string().optional(),
  status: z.enum(['draft', 'active']).optional()
}).passthrough();

export async function listCampaigns(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = listQuerySchema.parse(req.query);
    // User might be unauthenticated if browse is public, but for now we require auth via router
    const userId = (req as AuthenticatedRequest).userId!;
    const userRole = (req as AuthenticatedRequest).userRole;

    const result = await campaignsService.listCampaigns(userId, userRole, filters);
    res.json({ success: true, ...result });
  } catch (err) { 
    next(err); 
  }
}

export async function getCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) return next(new Error('ID is required'));

    const campaign = await campaignsService.getCampaignById(id);
    res.json({ success: true, data: campaign });
  } catch (err) { 
    next(err); 
  }
}

export async function saveCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    if (!userId) return next(new Error('User ID is required'));

    const { id } = req.params;
    if (!id) return next(new Error('ID is required'));

    await campaignsService.saveCampaign(userId, id);
    res.json({ success: true, message: 'Campaign saved' });
  } catch (err) {
    next(err);
  }
}

export async function unsaveCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    if (!userId) return next(new Error('User ID is required'));

    const { id } = req.params;
    if (!id) return next(new Error('ID is required'));

    await campaignsService.unsaveCampaign(userId, id);
    res.json({ success: true, message: 'Campaign unsaved' });
  } catch (err) {
    next(err);
  }
}

export async function getSavedCampaigns(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await campaignsService.getSavedCampaigns(userId, page, limit);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function createCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const campaignData = campaignBodySchema.parse(req.body);

    const data = await campaignsService.createCampaign(userId, campaignData);
    res.status(201).json({ success: true, data });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, errors: error.errors }) as any;
    next(error);
  }
}

export async function updateCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const { id } = req.params;
    if (!id) return next(new Error('ID is required'));
    const updates = campaignBodySchema.partial().parse(req.body);

    const data = await campaignsService.updateCampaign(userId, id, updates);
    res.json({ success: true, data });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, errors: error.errors }) as any;
    next(error);
  }
}

export async function deleteCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const { id } = req.params;
    if (!id) return next(new Error('ID is required'));

    await campaignsService.deleteCampaign(userId, id);
    res.json({ success: true, message: 'Campaign deleted' });
  } catch (err) {
    next(err);
  }
}

export async function updateCampaignStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const { id } = req.params;
    const { status } = req.body;
    
    if (!id || !status) return next(new Error('ID and status are required'));
    
    // Validate status string loosely
    if (!['draft', 'active', 'paused', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' }) as any;
    }

    const data = await campaignsService.updateCampaignStatus(userId, id, status);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
