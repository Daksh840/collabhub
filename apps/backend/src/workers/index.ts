import { Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { matchingService } from '../services/ai/matching.service';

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
        console.log(`[Worker] Updated embedding for influencer: ${job.data.influencerId}`);
      } else if (job.name === 'update_camp_embedding') {
        await matchingService.updateCampaignEmbedding(job.data.campaignId);
        console.log(`[Worker] Updated embedding for campaign: ${job.data.campaignId}`);
      }
    } catch (error) {
      console.error(`[Worker Error - embedding] Job ${job.id}:`, error);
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
        console.log(`[Worker] Refreshed matches for influencer: ${job.data.influencerId}`);
      }
    } catch (error) {
      console.error(`[Worker Error - match refresh] Job ${job.id}:`, error);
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

      console.log(`[Worker] Stats updated for influencer ${influencerId}: campaigns=${completedCampaigns}, earnings=₹${totalEarnings}, rating=${avgRating.toFixed(1)}`);
    } catch (error) {
      console.error(`[Worker Error - stats update] Job ${job.id}:`, error);
      throw error;
    }
  },
  { connection: redis as any }
);

// Worker events for logging
[embeddingWorker, matchRefreshWorker, statsUpdateWorker].forEach(worker => {
  worker.on('failed', (job, err) => {
    console.error(`[BullMQ failed] ${job?.name} failed with:`, err.message);
  });
});

console.log('✅ BullMQ Workers initialized');
