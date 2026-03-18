/**
 * Unit tests for payment.service.ts
 * Mocks: Stripe, Supabase, notificationsService
 * Coverage target: 100%
 */

// ── Mocks (must be before imports) ──────────────────────────────
const mockStripe = {
  paymentIntents: { create: jest.fn() },
  transfers: { create: jest.fn() },
  refunds: { create: jest.fn() },
  customers: { create: jest.fn() },
  subscriptions: { create: jest.fn() },
};

const mockSupabaseFrom = jest.fn();
const mockSupabaseAdmin = { from: mockSupabaseFrom };

jest.mock('../../src/config/stripe', () => ({ stripe: mockStripe }));
jest.mock('../../src/config/supabase', () => ({ supabaseAdmin: mockSupabaseAdmin }));
jest.mock('../../src/services/notifications.service', () => ({
  notificationsService: { notify: jest.fn() },
}));

import { paymentService, PLAN_CONFIG } from '../../src/services/payment.service';

// ── Helpers ─────────────────────────────────────────────────────
function mockChain(returnData: any, returnError: any = null) {
  const chain: any = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: returnData, error: returnError }),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
  };
  mockSupabaseFrom.mockReturnValue(chain);
  return chain;
}

// ── Tests ───────────────────────────────────────────────────────
describe('paymentService', () => {
  afterEach(() => jest.clearAllMocks());

  describe('PLAN_CONFIG', () => {
    it('should define 4 subscription plans', () => {
      expect(Object.keys(PLAN_CONFIG)).toHaveLength(4);
      expect(PLAN_CONFIG).toHaveProperty('starter');
      expect(PLAN_CONFIG).toHaveProperty('growth');
      expect(PLAN_CONFIG).toHaveProperty('agency');
      expect(PLAN_CONFIG).toHaveProperty('pro');
    });

    it('agency plan should cost 9999 INR', () => {
      expect(PLAN_CONFIG.agency.priceInr).toBe(9999);
    });
  });

  describe('createEscrowPayment', () => {
    it('should create a PaymentIntent for an active contract', async () => {
      const contract = {
        id: 'contract-1',
        status: 'active',
        influencer_id: 'inf-1',
        contract_number: 'COL-2024-ABC123',
        terms: { agreed_rate: 10000 },
        campaigns: { brand_id: 'brand-1', title: 'Test Campaign' },
      };

      const chain = mockChain(contract);
      chain.insert = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: { id: 'pay-1' }, error: null }),
        }),
      });

      mockStripe.paymentIntents.create.mockResolvedValue({
        id: 'pi_test',
        client_secret: 'cs_test',
      });

      const result = await paymentService.createEscrowPayment('contract-1');

      expect(mockStripe.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 1000000, // 10000 * 100
          currency: 'inr',
          metadata: { contractId: 'contract-1', type: 'escrow' },
        })
      );

      expect(result).toEqual({
        paymentId: 'pay-1',
        clientSecret: 'cs_test',
      });
    });

    it('should throw 404 if contract not found', async () => {
      mockChain(null, { message: 'not found' });
      await expect(paymentService.createEscrowPayment('bad-id')).rejects.toThrow('Contract not found');
    });

    it('should throw 400 if contract is not active', async () => {
      mockChain({ id: 'c1', status: 'draft', terms: { agreed_rate: 100 } });
      await expect(paymentService.createEscrowPayment('c1')).rejects.toThrow('Contract must be active');
    });
  });

  describe('releasePayment', () => {
    it('should create a Stripe Transfer for 92% of the amount', async () => {
      const payment = {
        id: 'pay-1',
        amount: 10000,
        platform_fee: 800,
        status: 'held',
        stripe_payment_intent_id: 'pi_test',
        contracts: { influencer_id: 'inf-1' },
      };

      // First call: payments query
      const paymentChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: payment, error: null }),
        update: jest.fn().mockReturnThis(),
      };

      // Second call: subscriptions query (connect ID)
      const subChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { stripe_customer_id: 'acct_test' }, error: null }),
      };

      let callCount = 0;
      mockSupabaseFrom.mockImplementation((table: string) => {
        if (table === 'payments' && callCount === 0) { callCount++; return paymentChain; }
        if (table === 'subscriptions') return subChain;
        // Subsequent payments/contracts calls are updates
        return { update: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({}) }) };
      });

      mockStripe.transfers.create.mockResolvedValue({ id: 'tr_test' });

      await paymentService.releasePayment('contract-1');

      expect(mockStripe.transfers.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 920000, // (10000 - 800) * 100
          currency: 'inr',
          destination: 'acct_test',
        })
      );
    });

    it('should throw if payment is not held', async () => {
      const chain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { status: 'released' }, error: null }),
      };
      mockSupabaseFrom.mockReturnValue(chain);

      await expect(paymentService.releasePayment('c1')).rejects.toThrow('not held in escrow');
    });
  });
});
