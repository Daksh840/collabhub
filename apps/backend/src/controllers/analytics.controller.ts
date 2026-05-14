/**
 * Analytics controller — maps HTTP requests to analytics service methods.
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { brandAnalytics, influencerAnalytics, adminAnalytics } from '../services/analytics.service';

// ─── Brand Endpoints ────────────────────────────────────────────────────────

/** GET /api/v1/analytics/brand/overview */
export async function getBrandOverview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await brandAnalytics.getOverview(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/brand/campaign/:id */
export async function getBrandCampaignReport(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await brandAnalytics.getCampaignReport(req.userId!, req.params.id as string);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/brand/spend */
export async function getBrandSpend(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await brandAnalytics.getSpendOverTime(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/brand/funnel */
export async function getBrandFunnel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaignId = req.query.campaignId as string | undefined;
    const data = await brandAnalytics.getApplicationFunnel(req.userId!, campaignId);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/brand/niches */
export async function getBrandNiches(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await brandAnalytics.getTopNiches(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/brand/insights */
export async function getBrandInsights(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await brandAnalytics.getInfluencerInsights(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

// ─── Influencer Endpoints ───────────────────────────────────────────────────

/** GET /api/v1/analytics/influencer/overview */
export async function getInfluencerOverview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await influencerAnalytics.getOverview(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/influencer/earnings */
export async function getInfluencerEarnings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await influencerAnalytics.getEarningsBreakdown(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/influencer/benchmarks */
export async function getInfluencerBenchmarks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await influencerAnalytics.getBenchmarks(req.userId!);
    res.json(data);
  } catch (err) { next(err); }
}

/** GET /api/v1/analytics/influencer/earnings/export */
export async function exportInfluencerEarnings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const csv = await influencerAnalytics.exportEarningsCSV(req.userId!);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="earnings_report.csv"');
    res.send(csv);
  } catch (err) { next(err); }
}

// ─── Admin Endpoints ────────────────────────────────────────────────────────

/** GET /api/v1/analytics/admin/overview */
export async function getAdminOverview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    // Admin role check should be handled in middleware/route guard
    const data = await adminAnalytics.getOverview();
    res.json(data);
  } catch (err) { next(err); }
}
