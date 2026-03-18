/**
 * Admin API routes — all under /api/v1/admin/*
 * Every route requires authenticate + requireRole('admin').
 */

import { Router, Response } from 'express';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { stripe } from '../config/stripe';

export const adminRouter = Router();

// All admin routes require authentication and admin role
adminRouter.use(authenticate, requireRole('admin'));

// ─── Dashboard Stats ───────────────────────────────────────────
adminRouter.get('/dashboard-stats', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [
      { count: totalUsers },
      { count: totalCampaigns },
      { count: openDisputes },
      { count: newSignups },
    ] = await Promise.all([
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('campaigns').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('disputes').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
    ]);

    // Platform revenue estimate from Stripe (last 30 days)
    let revenue = 0;
    try {
      const charges = await stripe.charges.list({
        created: { gte: Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000) },
        limit: 100,
      });
      revenue = charges.data.reduce((sum, c) => sum + (c.amount / 100), 0);
    } catch {
      // Stripe might not be configured yet
    }

    res.json({
      data: {
        totalUsers: totalUsers || 0,
        totalCampaigns: totalCampaigns || 0,
        openDisputes: openDisputes || 0,
        newSignups30d: newSignups || 0,
        revenue30d: revenue,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// ─── Users ─────────────────────────────────────────────────────
adminRouter.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const role = req.query.role as string | undefined;
    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabaseAdmin
      .from('users')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (role) query = query.eq('role', role);
    if (status) query = query.eq('status', status);
    if (search) query = query.or(`first_name.ilike.%${search}%,email.ilike.%${search}%`);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({
      data,
      total: count || 0,
      page,
      pageSize: limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

adminRouter.put('/users/:id/suspend', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const { error } = await supabaseAdmin
      .from('users')
      .update({ status: 'suspended', suspended_reason: reason || 'Admin action' })
      .eq('id', id);

    if (error) throw error;

    // Log to audit trail
    await supabaseAdmin.from('audit_logs').insert({
      action: 'user_suspended',
      target_id: id,
      admin_id: req.userId,
      details: { reason: reason || 'Admin action' },
    });

    res.json({ message: 'User suspended successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to suspend user' });
  }
});

adminRouter.put('/users/:id/verify', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAdmin
      .from('users')
      .update({ is_verified: true, verified_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;

    await supabaseAdmin.from('audit_logs').insert({
      action: 'user_verified',
      target_id: id,
      admin_id: req.userId,
      details: {},
    });

    res.json({ message: 'User verified successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify user' });
  }
});

// ─── Disputes ──────────────────────────────────────────────────
adminRouter.get('/disputes', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = req.query.status as string || 'open';

    const { data, error } = await supabaseAdmin
      .from('disputes')
      .select('*, contracts(*), campaigns(title)')
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch disputes' });
  }
});

adminRouter.put('/disputes/:id/resolve', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { resolution, notes, action } = req.body;
    // action: 'release_to_influencer' | 'refund_brand' | 'split' | 'request_info'

    const { error } = await supabaseAdmin
      .from('disputes')
      .update({
        status: action === 'request_info' ? 'pending_info' : 'resolved',
        resolution,
        resolution_notes: notes,
        resolved_by: req.userId,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;

    await supabaseAdmin.from('audit_logs').insert({
      action: 'dispute_resolved',
      target_id: id,
      admin_id: req.userId,
      details: { resolution, action, notes },
    });

    res.json({ message: 'Dispute resolved' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve dispute' });
  }
});

// ─── Payments ──────────────────────────────────────────────────
adminRouter.get('/payments', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabaseAdmin
      .from('payments')
      .select('*, campaigns(title)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      data,
      total: count || 0,
      page,
      pageSize: limit,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

adminRouter.post('/payments/:id/manual-release', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Mark payment as released in the DB
    const { error } = await supabaseAdmin
      .from('payments')
      .update({ status: 'released', released_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;

    await supabaseAdmin.from('audit_logs').insert({
      action: 'manual_payment_release',
      target_id: id,
      admin_id: req.userId,
      details: { reason: reason || 'Manual admin release' },
    });

    res.json({ message: 'Payment manually released' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to manually release payment' });
  }
});

// ─── Reports ───────────────────────────────────────────────────
adminRouter.get('/reports', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = req.query.status as string || 'open';

    const { data, error } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

adminRouter.put('/reports/:id/action', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { action, notes } = req.body;
    // action: 'warn' | 'suspend_7d' | 'suspend_30d' | 'suspend_permanent' | 'dismiss'

    const { error } = await supabaseAdmin
      .from('reports')
      .update({
        status: action === 'dismiss' ? 'dismissed' : 'actioned',
        action_taken: action,
        action_notes: notes,
        actioned_by: req.userId,
        actioned_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;

    await supabaseAdmin.from('audit_logs').insert({
      action: 'report_actioned',
      target_id: id,
      admin_id: req.userId,
      details: { action, notes },
    });

    res.json({ message: 'Report actioned' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to action report' });
  }
});
