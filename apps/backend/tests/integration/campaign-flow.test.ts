/**
 * Integration test: Full Campaign Application Flow
 * create campaign → apply → accept → contract → payment (escrow + release)
 *
 * This test mocks Stripe and Supabase but tests the full service orchestration.
 */

const mockStripe = {
  paymentIntents: { create: jest.fn() },
  transfers: { create: jest.fn() },
  refunds: { create: jest.fn() },
};
const mockSupabaseFrom = jest.fn();

jest.mock('../../src/config/stripe', () => ({ stripe: mockStripe }));
jest.mock('../../src/config/supabase', () => ({
  supabaseAdmin: { from: mockSupabaseFrom },
}));
jest.mock('../../src/services/notifications.service', () => ({
  notificationsService: { notify: jest.fn() },
}));
jest.mock('puppeteer', () => ({ launch: jest.fn() }));

import { contractService } from '../../src/services/contract.service';
import { paymentService } from '../../src/services/payment.service';

describe('Integration: Campaign → Contract → Payment Flow', () => {
  afterEach(() => jest.clearAllMocks());

  it('should complete the full flow from application to payment release', async () => {
    // ─── Step 1: Create contract from accepted application ───
    const application = {
      id: 'app-1',
      campaign_id: 'camp-1',
      influencer_id: 'inf-1',
      status: 'accepted',
      proposed_rate: 10000,
      campaigns: {
        brand_id: 'brand-1',
        deliverables: ['1 Reel'],
        start_date: '2024-06-01',
        end_date: '2024-06-30',
        budget_max: 10000,
        title: 'Summer Campaign',
      },
    };

    const draftContract = {
      id: 'contract-1',
      campaign_id: 'camp-1',
      influencer_id: 'inf-1',
      status: 'draft',
      contract_number: 'COL-2024-TEST01',
      terms: { agreed_rate: 10000, deliverables: ['1 Reel'], campaign_dates: { start: '2024-06-01', end: '2024-06-30' } },
    };

    // Mock the application lookup
    const appChain: any = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: application, error: null }),
    };
    const insertChain: any = {
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: draftContract, error: null }),
        }),
      }),
    };

    let step1Calls = 0;
    mockSupabaseFrom.mockImplementation(() => {
      step1Calls++;
      return step1Calls === 1 ? appChain : insertChain;
    });

    const contract = await contractService.createContractFromApplication('app-1');
    expect(contract.status).toBe('draft');
    expect(contract.terms.agreed_rate).toBe(10000);

    // ─── Step 2: Create escrow payment ───
    const activeContract = { ...draftContract, status: 'active', campaigns: { brand_id: 'brand-1', title: 'Summer Campaign' } };

    const paymentContractChain: any = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: activeContract, error: null }),
    };
    const paymentInsertChain: any = {
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: { id: 'pay-1' }, error: null }),
        }),
      }),
    };

    let step2Calls = 0;
    mockSupabaseFrom.mockImplementation(() => {
      step2Calls++;
      return step2Calls === 1 ? paymentContractChain : paymentInsertChain;
    });

    mockStripe.paymentIntents.create.mockResolvedValue({
      id: 'pi_integration_test',
      client_secret: 'cs_integration_test',
    });

    const escrow = await paymentService.createEscrowPayment('contract-1');
    expect(escrow.clientSecret).toBe('cs_integration_test');
    expect(mockStripe.paymentIntents.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1000000, currency: 'inr' })
    );

    // ─── Step 3: Release payment ───
    const heldPayment = {
      id: 'pay-1',
      amount: 10000,
      platform_fee: 800,
      status: 'held',
      contracts: { influencer_id: 'inf-1' },
    };

    const releasePaymentChain: any = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: heldPayment, error: null }),
    };
    const subChain: any = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: { stripe_customer_id: 'acct_inf_test' }, error: null }),
    };
    const updateChain: any = {
      update: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({}) }),
    };

    let step3Calls = 0;
    mockSupabaseFrom.mockImplementation((table: string) => {
      step3Calls++;
      if (table === 'payments' && step3Calls === 1) return releasePaymentChain;
      if (table === 'subscriptions') return subChain;
      return updateChain;
    });

    mockStripe.transfers.create.mockResolvedValue({ id: 'tr_integration_test' });

    await paymentService.releasePayment('contract-1');

    expect(mockStripe.transfers.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 920000, // (10000 - 800) * 100
        destination: 'acct_inf_test',
      })
    );
  });
});
