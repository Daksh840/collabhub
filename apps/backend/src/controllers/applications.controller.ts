import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { applicationsService } from '../services/applications.service';
import { AuthenticatedRequest } from '../middleware/auth';

const createApplicationSchema = z.object({
  campaignId: z.string().uuid(),
  pitchMessage: z.string().min(10).max(1000),
  proposedRate: z.number().min(0),
  proposedDeliverables: z.array(z.any()).optional(),
});

export async function createApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const data = createApplicationSchema.parse(req.body);
    const application = await applicationsService.createApplication(userId, data);
    res.status(201).json({ success: true, data: application });
  } catch (err) {
    next(err);
  }
}

export async function listApplications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const role = (req as AuthenticatedRequest).userRole;
    
    // basic pagination & filtering
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;
    
    const result = await applicationsService.listApplications(userId, role!, { page, limit, status });
    res.json({ success: true, ...result }); // result contains data and meta
  } catch (err) {
    next(err);
  }
}

export async function getApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    // userRole ensures brand or influencer can fetch their own context
    const application = await applicationsService.getApplication(userId, req.params.id!);
    res.json({ success: true, data: application });
  } catch (err) {
    next(err);
  }
}

export async function withdrawApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const updated = await applicationsService.withdrawApplication(userId, req.params.id!);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// ─── Brand-side endpoints ──────────────────────────────────────
export async function listCampaignApplications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const campaignId = req.params.campaignId;
    if (!campaignId) return next(new Error('Campaign ID is required'));

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const sort = req.query.sort as string;
    const status = req.query.status as string;

    const result = await applicationsService.listCampaignApplications(
      userId, campaignId, { page, limit, sort, status }
    );
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function shortlistApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const data = await applicationsService.shortlistApplication(userId, req.params.id!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function acceptApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const data = await applicationsService.acceptApplication(userId, req.params.id!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function rejectApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId!;
    const data = await applicationsService.rejectApplication(userId, req.params.id!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
