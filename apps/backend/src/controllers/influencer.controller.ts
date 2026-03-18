import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { influencerService } from '../services/influencer.service';
import { AuthenticatedRequest } from '../middleware/auth';

const updateProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  niche: z.array(z.string()).optional(),
  instagram_handle: z.string().optional(),
  tiktok_handle: z.string().optional(),
  youtube_handle: z.string().optional(),
  content_types: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  price_per_post: z.number().min(0).optional(),
  price_per_reel: z.number().min(0).optional(),
  price_per_story: z.number().min(0).optional(),
  portfolio_urls: z.array(z.string().url()).optional(),
});

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const profile = await influencerService.getProfile(userId);
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const data = updateProfileSchema.parse(req.body);
    const updated = await influencerService.updateProfile(userId, data);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const dashboard = await influencerService.getDashboard(userId);
    res.json({ success: true, data: dashboard });
  } catch (err) {
    next(err);
  }
}
