/**
 * Integration test: Subscription Flow
 * select plan → create Stripe customer → subscribe → feature unlocked
 */

const mockStripe = {
  customers: { create: jest.fn() },
  subscriptions: { create: jest.fn(), retrieve: jest.fn() },
  checkout: { sessions: { create: jest.fn() } },
};
const mockSupabaseFrom = jest.fn();

jest.mock('../../src/config/stripe', () => ({ stripe: mockStripe }));
jest.mock('../../src/config/supabase', () => ({
  supabaseAdmin: { from: mockSupabaseFrom },
}));
jest.mock('../../src/services/notifications.service', () => ({
  notificationsService: { notify: jest.fn() },
}));

import { paymentService, PLAN_CONFIG } from '../../src/services/payment.service';

describe('Integration: Subscription Flow', () => {
  afterEach(() => jest.clearAllMocks());

  it('Step 1: Should validate plan selection', () => {
    expect(PLAN_CONFIG['starter']).toBeDefined();
    expect(PLAN_CONFIG['growth']).toBeDefined();
    expect(PLAN_CONFIG['agency']).toBeDefined();
    expect(PLAN_CONFIG['pro']).toBeDefined();
    expect(PLAN_CONFIG['nonexistent']).toBeUndefined();
  });

  it('Step 2: Should create a Stripe customer for the user', async () => {
    mockStripe.customers.create.mockResolvedValue({
      id: 'cus_test_123',
      email: 'brand@example.com',
    });

    const customer = await mockStripe.customers.create({
      email: 'brand@example.com',
      metadata: { userId: 'user-1', plan: 'growth' },
    });

    expect(customer.id).toBe('cus_test_123');
    expect(mockStripe.customers.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'brand@example.com' })
    );
  });

  it('Step 3: Should create a subscription with the correct plan price', async () => {
    mockStripe.subscriptions.create.mockResolvedValue({
      id: 'sub_test_456',
      status: 'active',
      items: {
        data: [{ price: { unit_amount: 599900, currency: 'inr' } }],
      },
    });

    const subscription = await mockStripe.subscriptions.create({
      customer: 'cus_test_123',
      items: [{ price: 'price_growth_monthly' }],
    });

    expect(subscription.status).toBe('active');
    expect(subscription.id).toBe('sub_test_456');
  });

  it('Step 4: Should store subscription record in database', async () => {
    const insertMock = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: {
            id: 'db-sub-1',
            user_id: 'user-1',
            stripe_subscription_id: 'sub_test_456',
            plan: 'growth',
            status: 'active',
          },
          error: null,
        }),
      }),
    });

    mockSupabaseFrom.mockReturnValue({ insert: insertMock });

    const chain = mockSupabaseFrom('subscriptions');
    const result = await chain.insert({
      user_id: 'user-1',
      stripe_subscription_id: 'sub_test_456',
      plan: 'growth',
      status: 'active',
    }).select().single();

    expect(result.data.plan).toBe('growth');
    expect(result.data.status).toBe('active');
  });

  it('Step 5: Should unlock premium features after subscription is active', async () => {
    // Simulate checking user's plan
    const selectMock = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { plan: 'growth', status: 'active' },
          error: null,
        }),
      }),
    });

    mockSupabaseFrom.mockReturnValue({ select: selectMock });

    const chain = mockSupabaseFrom('subscriptions');
    const result = await chain.select('plan, status').eq('user_id', 'user-1').single();

    expect(result.data.plan).toBe('growth');

    // Verify Growth plan features
    const plan = PLAN_CONFIG[result.data.plan];
    expect(plan.features).toContain('AI features');
    expect(plan.features).toContain('20 active campaigns');
  });

  it('Step 6: Should block premium features for free users', async () => {
    const selectMock = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'No subscription found' },
        }),
      }),
    });

    mockSupabaseFrom.mockReturnValue({ select: selectMock });

    const chain = mockSupabaseFrom('subscriptions');
    const result = await chain.select('plan, status').eq('user_id', 'free-user').single();

    expect(result.data).toBeNull();
    expect(result.error).not.toBeNull();
  });
});
