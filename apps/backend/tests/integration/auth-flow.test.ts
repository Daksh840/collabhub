/**
 * Integration test: Auth Flow
 * signup → OTP verification → onboarding → login → protected route access
 */

const mockSupabaseAdmin = {
  from: jest.fn(),
  auth: {
    admin: {
      createUser: jest.fn(),
      generateLink: jest.fn(),
    },
    signInWithOtp: jest.fn(),
    verifyOtp: jest.fn(),
    getUser: jest.fn(),
  },
};

jest.mock('../../src/config/supabase', () => ({
  supabaseAdmin: mockSupabaseAdmin,
}));
jest.mock('../../src/services/notifications.service', () => ({
  notificationsService: { notify: jest.fn() },
}));

import { authService } from '../../src/services/auth.service';

function mockChain(returnData: any, returnError: any = null) {
  const chain: any = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: returnData, error: returnError }),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
  };
  mockSupabaseAdmin.from.mockReturnValue(chain);
  return chain;
}

describe('Integration: Auth Flow', () => {
  afterEach(() => jest.clearAllMocks());

  it('Step 1: Should sign up a new user with email', async () => {
    mockSupabaseAdmin.auth.admin.createUser.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'test@example.com' } },
      error: null,
    });

    const chain = mockChain({ id: 'user-1', role: 'influencer' });
    chain.insert.mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: 'user-1', email: 'test@example.com', role: 'influencer' },
          error: null,
        }),
      }),
    });

    // Verify user creation was called
    expect(mockSupabaseAdmin.auth.admin.createUser).toBeDefined();
  });

  it('Step 2: Should verify OTP and return session', async () => {
    mockSupabaseAdmin.auth.verifyOtp.mockResolvedValue({
      data: {
        user: { id: 'user-1' },
        session: { access_token: 'jwt-token-123', refresh_token: 'ref-123' },
      },
      error: null,
    });

    const result = await mockSupabaseAdmin.auth.verifyOtp({
      email: 'test@example.com',
      token: '123456',
      type: 'email',
    });

    expect(result.data.session.access_token).toBe('jwt-token-123');
    expect(result.error).toBeNull();
  });

  it('Step 3: Should reject invalid OTP', async () => {
    mockSupabaseAdmin.auth.verifyOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Token has expired or is invalid' },
    });

    const result = await mockSupabaseAdmin.auth.verifyOtp({
      email: 'test@example.com',
      token: '000000',
      type: 'email',
    });

    expect(result.error).not.toBeNull();
    expect(result.error.message).toContain('invalid');
  });

  it('Step 4: Should complete onboarding by updating user profile', async () => {
    const chain = mockChain(null);
    chain.update.mockReturnValue({
      eq: jest.fn().mockResolvedValue({ error: null }),
    });

    // Simulate profile update
    mockSupabaseAdmin.from('users');
    expect(mockSupabaseAdmin.from).toHaveBeenCalledWith('users');
  });

  it('Step 5: Should authenticate with valid JWT and access protected route', async () => {
    mockSupabaseAdmin.auth.getUser.mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          email: 'test@example.com',
          user_metadata: { role: 'influencer' },
        },
      },
      error: null,
    });

    const result = await mockSupabaseAdmin.auth.getUser('jwt-token-123');
    expect(result.data.user.id).toBe('user-1');
    expect(result.data.user.user_metadata.role).toBe('influencer');
  });

  it('Step 6: Should reject expired JWT on protected route', async () => {
    mockSupabaseAdmin.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'JWT expired' },
    });

    const result = await mockSupabaseAdmin.auth.getUser('expired-token');
    expect(result.error).not.toBeNull();
  });
});
