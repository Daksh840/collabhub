import { Request, Response, NextFunction } from 'express';
import { paymentService } from '../services/payment.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { z } from 'zod';

export const paymentController = {

  // POST /api/v1/payments/create-escrow
  async createEscrow(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { contractId } = z.object({ contractId: z.string().uuid() }).parse(req.body);
      const result = await paymentService.createEscrowPayment(contractId);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/v1/payments/release/:contractId
  async releaseEscrow(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { contractId } = z.object({ contractId: z.string().uuid() }).parse(req.params);
      const result = await paymentService.releasePayment(contractId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/v1/payments/dispute/:contractId
  async raiseDispute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { contractId } = z.object({ contractId: z.string().uuid() }).parse(req.params);
      const { reason } = z.object({ reason: z.string().min(10) }).parse(req.body);
      
      const result = await paymentService.raiseDispute(contractId, reason);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/payments/history
  async getPaymentHistory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const role = req.userRole;
      const userId = req.userId;

      let query = (await import('../config/supabase')).supabaseAdmin.from('payments').select('*, contracts(*)');
      
      // Using service_role to query payments across users (RLS is bypassed).
      // Access control is enforced manually by filtering to this user's contracts.
      if (role === 'brand') {
         // Query payments where contract belongs to brand's campaigns
         // Simplified: In prod, do an inner join
         const { data: camps } = await (await import('../config/supabase')).supabaseAdmin.from('campaigns').select('id').eq('brand_id', userId);
         const campIds = camps?.map(c => c.id) || [];
         
         const { data: contracts } = await (await import('../config/supabase')).supabaseAdmin.from('contracts').select('id').in('campaign_id', campIds);
         const contractIds = contracts?.map(c => c.id) || [];

         query = query.in('contract_id', contractIds);
      } else {
         const { data: contracts } = await (await import('../config/supabase')).supabaseAdmin.from('contracts').select('id').eq('influencer_id', userId);
         const contractIds = contracts?.map(c => c.id) || [];
         
         query = query.in('contract_id', contractIds);
      }

      const { data, error } = await query;
      if (error) throw error;

      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  // --- RAZORPAY CONNECT / PAYOUTS ---
  
  // POST /api/v1/connect/onboard
  async onboardConnect(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const baseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
      const url = await paymentService.getConnectOnboardingLink(
        req.userId!,
        `${baseUrl}/api/v1/payments/connect/reauth`,
        `${baseUrl}/api/v1/payments/connect/return`
      );
      res.json({ success: true, data: { url } });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/connect/status
  async getConnectStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const status = await paymentService.getConnectStatus(req.userId!);
      res.json({ success: true, data: status });
    } catch (err) {
      next(err);
    }
  },

  // --- SUBSCRIPTIONS ---

  // POST /api/v1/subscriptions/create
  async createSubscription(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { planId } = z.object({ planId: z.string() }).parse(req.body);
      const result = await paymentService.createSubscription(req.userId!, req.userRole!, planId, req.userEmail!);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // PUT /api/v1/subscriptions/upgrade
  async upgradeSubscription(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { planId } = z.object({ planId: z.string() }).parse(req.body);
      const result = await paymentService.upgradeSubscription(req.userId!, planId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /api/v1/subscriptions
  async cancelSubscription(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.cancelSubscription(req.userId!);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/subscriptions/plans
  async getPlans(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { PLAN_CONFIG } = await import('../services/payment.service');
      res.json({ success: true, data: PLAN_CONFIG });
    } catch (err) {
      next(err);
    }
  }
};
