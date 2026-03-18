/**
 * Unit tests for contract.service.ts
 * Tests lifecycle transitions: draft → sent → negotiating → active → completed → disputed
 */

const mockSupabaseFrom = jest.fn();
jest.mock('../../src/config/supabase', () => ({
  supabaseAdmin: { from: mockSupabaseFrom },
}));
jest.mock('../../src/services/notifications.service', () => ({
  notificationsService: { notify: jest.fn() },
}));
jest.mock('puppeteer', () => ({ launch: jest.fn() }));

import { contractService } from '../../src/services/contract.service';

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

describe('contractService', () => {
  afterEach(() => jest.clearAllMocks());

  describe('createContractFromApplication', () => {
    it('should create a draft contract from an accepted application', async () => {
      const application = {
        id: 'app-1',
        campaign_id: 'camp-1',
        influencer_id: 'inf-1',
        status: 'accepted',
        proposed_rate: 5000,
        campaigns: {
          deliverables: ['1 Reel', '2 Stories'],
          description: 'Fashion shoot',
          start_date: '2024-06-01',
          end_date: '2024-06-30',
          budget_max: 5000,
        },
      };

      const createdContract = {
        id: 'contract-1',
        campaign_id: 'camp-1',
        influencer_id: 'inf-1',
        status: 'draft',
        contract_number: 'COL-2024-ABC123',
        terms: {
          deliverables: ['1 Reel', '2 Stories'],
          agreed_rate: 5000,
          campaign_dates: { start: '2024-06-01', end: '2024-06-30' },
        },
      };

      // Application select
      const appChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: application, error: null }),
      };
      // Contract insert
      const contractChain: any = {
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: createdContract, error: null }),
          }),
        }),
      };

      let callCount = 0;
      mockSupabaseFrom.mockImplementation(() => {
        callCount++;
        return callCount === 1 ? appChain : contractChain;
      });

      const result = await contractService.createContractFromApplication('app-1');

      expect(result.status).toBe('draft');
      expect(result.terms.agreed_rate).toBe(5000);
      expect(result.terms.deliverables).toEqual(['1 Reel', '2 Stories']);
    });

    it('should throw 400 if application is not accepted', async () => {
      mockChain({ id: 'app-1', status: 'pending' });
      await expect(contractService.createContractFromApplication('app-1')).rejects.toThrow('must be accepted');
    });

    it('should throw 404 if application not found', async () => {
      mockChain(null, { message: 'not found' });
      await expect(contractService.createContractFromApplication('bad-id')).rejects.toThrow('not found');
    });
  });

  describe('sendContractToInfluencer', () => {
    it('should update status from draft to sent', async () => {
      const updateMock = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ error: null }),
        }),
      });
      const selectMock = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { influencer_id: 'inf-1', campaigns: { title: 'Test' } },
            error: null,
          }),
        }),
      });

      let callCount = 0;
      mockSupabaseFrom.mockImplementation(() => {
        callCount++;
        return callCount === 1
          ? { update: updateMock }
          : { select: selectMock };
      });

      await contractService.sendContractToInfluencer('contract-1');
      expect(updateMock).toHaveBeenCalledWith({ status: 'sent' });
    });
  });

  describe('requestChanges', () => {
    it('should transition status to negotiating', async () => {
      const contract = {
        id: 'contract-1',
        influencer_id: 'inf-1',
        status: 'sent',
        terms: { agreed_rate: 5000 },
      };
      const updateMock = jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ error: null }),
      });

      let callCount = 0;
      mockSupabaseFrom.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({ data: contract, error: null }),
              }),
            }),
          };
        }
        return { update: updateMock };
      });

      await contractService.requestChanges('contract-1', 'inf-1', 'Increase rate');
      expect(updateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'negotiating',
          terms: expect.objectContaining({ negotiation_used: true }),
        })
      );
    });

    it('should throw if influencer is unauthorized', async () => {
      mockChain({ id: 'c1', influencer_id: 'inf-1', status: 'sent', terms: {} });
      await expect(contractService.requestChanges('c1', 'inf-wrong', 'changes')).rejects.toThrow('Unauthorized');
    });

    it('should throw if negotiation already used', async () => {
      mockChain({
        id: 'c1',
        influencer_id: 'inf-1',
        status: 'sent',
        terms: { negotiation_used: true },
      });
      await expect(contractService.requestChanges('c1', 'inf-1', 'more changes')).rejects.toThrow('already used');
    });
  });
});
