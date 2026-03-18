/**
 * GDPR compliance routes — data export and account hard-delete.
 * Available for all authenticated users on their own data.
 */

import { Router, Response } from 'express';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';

export const gdprRouter = Router();
gdprRouter.use(authenticate);

/**
 * GET /api/v1/gdpr/export
 * Returns a JSON dump of all user data (GDPR Article 20 — Right to data portability).
 */
gdprRouter.get('/export', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const [
      { data: profile },
      { data: campaigns },
      { data: applications },
      { data: contracts },
      { data: payments },
      { data: messages },
      { data: notifications },
    ] = await Promise.all([
      supabaseAdmin.from('users').select('*').eq('id', userId).single(),
      supabaseAdmin.from('campaigns').select('*').eq('brand_id', userId),
      supabaseAdmin.from('applications').select('*').eq('influencer_id', userId),
      supabaseAdmin.from('contracts').select('*').or(`brand_id.eq.${userId},influencer_id.eq.${userId}`),
      supabaseAdmin.from('payments').select('*').or(`payer_id.eq.${userId},payee_id.eq.${userId}`),
      supabaseAdmin.from('messages').select('*').eq('sender_id', userId),
      supabaseAdmin.from('notifications').select('*').eq('user_id', userId),
    ]);

    const exportData = {
      exported_at: new Date().toISOString(),
      user: profile,
      campaigns: campaigns || [],
      applications: applications || [],
      contracts: contracts || [],
      payments: payments || [],
      messages: messages || [],
      notifications: notifications || [],
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="collabhub-data-export-${userId}.json"`);
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: 'Failed to export user data' });
  }
});

/**
 * DELETE /api/v1/gdpr/delete-account
 * Hard-deletes all user data with cascade (GDPR Article 17 — Right to erasure).
 */
gdprRouter.delete('/delete-account', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId!;

    // Delete in order of dependencies (most dependent first)
    await supabaseAdmin.from('notifications').delete().eq('user_id', userId);
    await supabaseAdmin.from('messages').delete().eq('sender_id', userId);
    await supabaseAdmin.from('conversation_participants').delete().eq('user_id', userId);
    await supabaseAdmin.from('reviews').delete().or(`reviewer_id.eq.${userId},reviewed_id.eq.${userId}`);
    await supabaseAdmin.from('applications').delete().eq('influencer_id', userId);
    await supabaseAdmin.from('contracts').delete().or(`brand_id.eq.${userId},influencer_id.eq.${userId}`);
    await supabaseAdmin.from('campaigns').delete().eq('brand_id', userId);
    await supabaseAdmin.from('user_push_tokens').delete().eq('user_id', userId);

    // Log the deletion before deleting the user record (for compliance audit)
    await supabaseAdmin.from('audit_logs').insert({
      action: 'account_deleted_gdpr',
      target_id: userId,
      admin_id: userId, // Self-deletion
      details: { reason: 'User-requested GDPR deletion' },
    });

    // Delete the user profile
    await supabaseAdmin.from('users').delete().eq('id', userId);

    // Delete the Supabase Auth user
    await supabaseAdmin.auth.admin.deleteUser(userId);

    res.json({ message: 'Account and all associated data permanently deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete account' });
  }
});
