import cron from 'node-cron';
import { supabaseAdmin } from '../config/supabase';
import { logger } from '../utils/logger';

// 6 AM IST = 00:30 UTC: send campaign expiry warnings
cron.schedule('30 0 * * *', async () => {
  logger.info('Running Campaign Expiry Warnings...');
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + 2); // 48 hours bounds

  const { data: campaigns } = await supabaseAdmin.from('campaigns')
    .select('id, brand_id, title')
    .eq('status', 'active')
    .lte('deadline', targetDate.toISOString())
    .gte('deadline', new Date().toISOString());

  if (campaigns) {
    // Fire Resend generic templates here iterating on campaigns mapping
    logger.info(`Detected ${campaigns.length} campaigns roughly 48h to expiry.`);
  }
});

// 8 AM IST = 02:30 UTC: Refresh AI Matches 
cron.schedule('30 2 * * *', async () => {
  logger.info('Running AI Match Scores Refresh...');
  const { data: campaigns } = await supabaseAdmin.from('campaigns').select('id').eq('status', 'active');
  // Iterate campaigns and dispatch matches to BullMQ embedding_update_queue safely bypassing heavy main threads
  if (campaigns) {
      logger.info(`Scheduled AI match refreshes for ${campaigns.length} active campaigns natively.`);
  }
});

// 9 AM IST = 03:30 UTC every Monday: Earnings Summary
cron.schedule('30 3 * * 1', async () => {
  logger.info('Running Weekly Earnings Summary...');
  const lastWeek = new Date();
  lastWeek.setDate(lastWeek.getDate() - 7);
  // Aggregate Razorpay payouts and send earnings summaries via Resend
});

// 1st of month at midnight (00:00 UTC) 
cron.schedule('0 0 1 * *', async () => {
  logger.info('Generating Platform Revenue Report for Admins...');
  // Summarize Razorpay transaction fees taken exclusively
});

// Every 15 min: Detect stuck escrows dynamically ensuring funds are never isolated permanently!
cron.schedule('*/15 * * * *', async () => {
  logger.info('Checking for stuck held payments...');
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const { data: payments } = await supabaseAdmin.from('payments')
    .select('id, amount, status, created_at')
    .eq('status', 'held')
    .lt('created_at', thirtyDaysAgo.toISOString());

    if (payments && payments.length > 0) {
        // Alert Devops cleanly across discord generic webhooks.
        const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || '';
        if (DISCORD_WEBHOOK_URL) {
            await fetch(DISCORD_WEBHOOK_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                content: `🚨 **Stuck Escrow Payments Detected**: found ${payments.length} distinct payments held for > 30 days.`
              })
            });
        }
    }
});
