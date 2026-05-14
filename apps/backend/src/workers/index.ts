import { Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { matchingService } from '../services/ai/matching.service';
import { logger } from '../utils/logger';

/**
 * Worker: embedding_update_queue
 * Re-generates OpenAI embeddings when a profile or campaign changes.
 */
export const embeddingWorker = new Worker(
  'embedding_update_queue',
  async (job: Job) => {
    try {
      if (job.name === 'update_inf_embedding') {
        await matchingService.updateInfluencerEmbedding(job.data.influencerId);
        logger.info('Worker: updated influencer embedding', { influencerId: job.data.influencerId });
      } else if (job.name === 'update_camp_embedding') {
        await matchingService.updateCampaignEmbedding(job.data.campaignId);
        logger.info('Worker: updated campaign embedding', { campaignId: job.data.campaignId });
      }
    } catch (error) {
      logger.error('Worker error: embedding', { jobId: job.id, error });
      throw error; // Let BullMQ retry
    }
  },
  { 
    connection: redis as any,
    concurrency: 5 // Process 5 embedding updates concurrently
  }
);

/**
 * Worker: match_refresh_queue
 * Nightly/batch job to recompute scores.
 */
export const matchRefreshWorker = new Worker(
  'match_refresh_queue',
  async (job: Job) => {
    try {
      if (job.name === 'refresh_influencer_matches') {
        // Compute for all active campaigns (force bypass cache)
        await matchingService.rankCampaignsForInfluencer(job.data.influencerId, 50, true);
        logger.info('Worker: refreshed matches for influencer', { influencerId: job.data.influencerId });
      }
    } catch (error) {
      logger.error('Worker error: match refresh', { jobId: job.id, error });
      throw error;
    }
  },
  { connection: redis as any }
);

/**
 * Worker: stats_update_queue
 * Nightly/batch job to update social stats.
 */
export const statsUpdateWorker = new Worker(
  'stats_update_queue',
  async (job: Job) => {
    const { influencerId } = job.data;
    try {
      const { supabaseAdmin } = await import('../config/supabase');

      // 1. Count completed campaigns
      const { count: completedCampaigns } = await supabaseAdmin
        .from('contracts')
        .select('id', { count: 'exact', head: true })
        .eq('influencer_id', influencerId)
        .eq('status', 'completed');

      // 2. Sum total earnings from released payments
      const { data: payments } = await supabaseAdmin
        .from('payments')
        .select('amount, platform_fee, contracts!inner(influencer_id)')
        .eq('contracts.influencer_id', influencerId)
        .eq('status', 'released');

      const totalEarnings = (payments || []).reduce((sum, p) => sum + (p.amount - p.platform_fee), 0);

      // 3. Compute average rating from past campaigns
      const { data: ratings } = await supabaseAdmin
        .from('applications')
        .select('brand_rating')
        .eq('influencer_id', influencerId)
        .not('brand_rating', 'is', null);

      const avgRating = ratings && ratings.length > 0
        ? ratings.reduce((sum, r) => sum + (r.brand_rating || 0), 0) / ratings.length
        : 0;

      // 4. Update the influencer profile with recomputed stats
      await supabaseAdmin
        .from('influencer_profiles')
        .update({
          total_campaigns_completed: completedCampaigns || 0,
          total_earnings: totalEarnings,
          rating: Math.round(avgRating * 10) / 10,
        })
        .eq('id', influencerId);

      logger.info('Worker: stats updated for influencer', {
        influencerId,
        campaigns: completedCampaigns,
        earnings: totalEarnings,
        rating: Number(avgRating.toFixed(1)),
      });
    } catch (error) {
      logger.error('Worker error: stats update', { jobId: job.id, error });
      throw error;
    }
  },
  { connection: redis as any }
);

// Worker events for logging
[embeddingWorker, matchRefreshWorker, statsUpdateWorker].forEach(worker => {
  worker.on('failed', (job, err) => {
    logger.error('BullMQ job failed', { jobName: job?.name, error: err.message });
  });
});

logger.info('BullMQ workers initialized');
