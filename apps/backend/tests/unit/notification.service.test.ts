/**
 * Unit tests for notifications.service.ts
 * Mocks: Expo push SDK, Resend email, Supabase
 */

const mockExpoPush = jest.fn();
const mockResendSend = jest.fn();
const mockSupabaseFrom = jest.fn();

jest.mock('expo-server-sdk', () => ({
  Expo: jest.fn().mockImplementation(() => ({
    sendPushNotificationsAsync: mockExpoPush,
    isExpoPushToken: jest.fn().mockReturnValue(true),
    chunkPushNotifications: jest.fn((msgs: any[]) => [msgs]),
  })),
}));
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockResendSend },
  })),
}));
jest.mock('../../src/config/supabase', () => ({
  supabaseAdmin: { from: mockSupabaseFrom },
}));

import { notificationsService } from '../../src/services/notifications.service';

// ── Helpers ─────────────────────────────────────────────────────
function mockChain(returnData: any, returnError: any = null) {
  const chain: any = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: returnData, error: returnError }),
    insert: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    range: jest.fn().mockResolvedValue({ data: returnData, error: returnError, count: 1 }),
  };
  mockSupabaseFrom.mockReturnValue(chain);
  return chain;
}

describe('notificationsService', () => {
  afterEach(() => jest.clearAllMocks());

  describe('_buildTemplate', () => {
    it('should generate correct template for APPLICATION_RECEIVED', () => {
      const result = notificationsService._buildTemplate(
        'application_received' as any,
        { campaignTitle: 'Summer Collab' }
      );
      expect(result.title).toContain('Application');
      expect(result.body).toContain('Summer Collab');
    });

    it('should generate correct template for CONTRACT_SENT with email HTML', () => {
      const result = notificationsService._buildTemplate(
        'contract_sent' as any,
        { campaignTitle: 'Test', contractId: 'c1' }
      );
      expect(result.title).toContain('Contract');
      expect(result.emailHtml).toBeDefined();
      expect(result.emailHtml).toContain('c1');
    });

    it('should generate correct template for PAYMENT_RELEASED', () => {
      const result = notificationsService._buildTemplate(
        'payment_released' as any,
        { campaignTitle: 'FashionX', amount: '$5,000' }
      );
      expect(result.title).toContain('Released');
      expect(result.body).toContain('FashionX');
    });

    it('should return default template for unknown type', () => {
      const result = notificationsService._buildTemplate('unknown_type' as any, {});
      expect(result.title).toBe('Notification');
    });
  });

  describe('listNotifications', () => {
    it('should return paginated notifications with unread count', async () => {
      const notifications = [
        { id: 'n1', title: 'Test', is_read: false },
      ];

      const chain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        range: jest.fn().mockResolvedValue({ data: notifications, error: null, count: 1 }),
      };
      const unreadChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
      };

      let callIdx = 0;
      mockSupabaseFrom.mockImplementation(() => {
        callIdx++;
        return callIdx === 1 ? chain : unreadChain;
      });

      // The second eq call chains differently for unread count
      unreadChain.eq.mockResolvedValue({ count: 1 });

      const result = await notificationsService.listNotifications('user-1', 1, 20);
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('notify', () => {
    it('should insert notification record in DB', async () => {
      const insertMock = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: { id: 'n1' }, error: null }),
        }),
      });
      const tokenChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ data: [], error: null }),
      };
      const userChain: any = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { email: 'test@example.com' }, error: null }),
      };

      let callIdx = 0;
      mockSupabaseFrom.mockImplementation((table: string) => {
        callIdx++;
        if (table === 'notifications') return { insert: insertMock };
        if (table === 'user_push_tokens') return tokenChain;
        if (table === 'users') return userChain;
        return { select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis() };
      });

      await notificationsService.notify('user-1', 'new_message' as any, { senderName: 'Alex' });

      expect(insertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-1',
          type: 'new_message',
          is_read: false,
        })
      );
    });
  });
});
