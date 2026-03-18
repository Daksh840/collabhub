import { Request, Response, NextFunction } from 'express';
import { matchingService } from '../services/ai/matching.service';
import { aiBriefService } from '../services/ai/brief.service';
import { z } from 'zod';

const briefSchema = z.object({
  title: z.string(),
  description: z.string(),
  niche_targets: z.array(z.string()),
  deliverables: z.array(z.string()).optional(),
  dos_and_donts: z.string().optional(),
  target_audience: z.array(z.string()).optional(),
});

export const aiController = {
  async getMatchScore(req: Request, res: Response, next: NextFunction) {
    try {
      const { influencerId, campaignId } = req.query;
      if (!influencerId || !campaignId || typeof influencerId !== 'string' || typeof campaignId !== 'string') {
        return res.status(400).json({ success: false, error: 'influencerId and campaignId are required queries' }) as any;
      }

      const match = await matchingService.calculateMatchScore(influencerId, campaignId);
      
      // We don't want to generate explanation dynamically on every single list fetch, 
      // but for a direct detail fetch, it's nice:
      const explain = req.query.explain === 'true';
      if (explain) {
        // Fetch profiles again briefly for text context
        const inf = await (await import('../config/supabase')).supabaseAdmin.from('influencer_profiles').select('*').eq('id', influencerId as string).single();
        const camp = await (await import('../config/supabase')).supabaseAdmin.from('campaigns').select('*').eq('id', campaignId as string).single();
        if (inf.data && camp.data) {
          match.explanation = await matchingService.generateMatchExplanation(match.breakdown, inf.data, camp.data);
        }
      }

      res.json({ success: true, data: match });
    } catch (error) {
      next(error);
    }
  },

  async getRankedCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // influencerId
      const ranked = await matchingService.rankCampaignsForInfluencer(id as string, 20);
      res.json({ success: true, data: ranked });
    } catch (error) {
      next(error);
    }
  },

  async getRankedInfluencers(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // campaignId
      const ranked = await matchingService.rankInfluencersForCampaign(id as string, 20);
      res.json({ success: true, data: ranked });
    } catch (error) {
      next(error);
    }
  },

  async generateBrief(req: Request, res: Response, next: NextFunction) {
    try {
      const rawInput = briefSchema.parse(req.body);
      const output = await aiBriefService.generateCampaignBrief(rawInput);
      res.json({ success: true, data: { brief: output } });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, errors: error.errors }) as any;
      }
      next(error);
    }
  },

  async refreshMatches(req: Request, res: Response, next: NextFunction) {
    try {
      const { influencerId } = req.params;
      // Triggers the queue in reality, here we can manually invoke it if bull is absent:
      // await matchingService.updateInfluencerEmbedding(influencerId);
      // But we will enqueue this properly when workers are set up.
      // For now we'll just return acknowledged.
      
      const { Queue } = await import('bullmq');
      const { redis } = await import('../config/redis');
      const queue = new Queue('embedding_update_queue', { connection: redis as any });
      await queue.add('update_inf_embedding', { influencerId });

      res.json({ success: true, message: 'Match refresh queued successfully' });
    } catch (error) {
      next(error);
    }
  }
};
