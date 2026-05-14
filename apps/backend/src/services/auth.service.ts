/**
 * Auth service — complete business logic for all authentication flows.
 * Uses Supabase Auth Admin API for server-side user management.
 */

import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export const authService = {
  /**
   * FLOW 1 — Influencer sign-up via phone OTP.
   * Creates a user with the 'influencer' role and sends an OTP to the provided phone.
   * If an email is provided, it's attached to the user profile.
   */
  async signupInfluencer(phone: string, email?: string) {
    // Create user with phone via Admin API
    const { data: user, error: createError } = await supabaseAdmin.auth.admin.createUser({
      phone,
      email: email || undefined,
      phone_confirm: false,
      email_confirm: false,
      user_metadata: {
        role: 'influencer',
        onboarding_completed: false,
      },
    });

    if (createError) {
      // If user already exists, that's fine — they may be re-requesting OTP
      if (createError.message?.includes('already been registered') || createError.status === 422) {
        // Just send a fresh OTP
        const { error: otpError } = await supabaseAdmin.auth.signInWithOtp({ phone });
        if (otpError) throw createAppError(otpError.message, otpError.status || 500);
        return { message: 'OTP sent to existing phone number', isExisting: true };
      }
      throw createAppError(createError.message, createError.status || 500);
    }

    // Send OTP to the new user's phone
    const { error: otpError } = await supabaseAdmin.auth.signInWithOtp({ phone });
    if (otpError) throw createAppError(otpError.message, otpError.status || 500);

    return { message: 'OTP sent successfully', userId: user.user.id, isExisting: false };
  },

  /**
   * FLOW 2 — Brand sign-up via email + password.
   * Creates a user with the 'brand' role and sends a verification email.
   */
  async signupBrand(email: string, password: string, fullName: string) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false, // Require email verification
      user_metadata: {
        role: 'brand',
        full_name: fullName,
        onboarding_completed: false,
      },
    });

    if (error) {
      if (error.message?.includes('already been registered') || error.status === 422) {
        throw createAppError('An account with this email already exists. Please log in.', 409);
      }
      throw createAppError(error.message, error.status || 500);
    }

    // Send email verification via magic link
    const { error: verifyError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup',
      email,
      password,
    });

    if (verifyError) {
      logger.error('Failed to send verification email', { error: verifyError.message });
    }

    return {
      message: 'Account created. Please check your email to verify.',
      userId: data.user.id,
    };
  },

  /**
   * Send OTP for phone login (returning users).
   */
  async sendLoginOtp(phone: string) {
    const { error } = await supabaseAdmin.auth.signInWithOtp({ phone });
    if (error) {
      throw createAppError(error.message, error.status || 500);
    }
    return { message: 'OTP sent successfully' };
  },

  /**
   * Verify phone OTP — completes influencer sign-up or phone login.
   */
  async verifyOtp(phone: string, token: string) {
    const { data, error } = await supabaseAdmin.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });

    if (error) {
      throw createAppError(error.message, error.status || 401);
    }

    return {
      session: data.session,
      user: data.user,
    };
  },

  /**
   * FLOW 4 — Email + password login (both roles).
   */
  async loginWithPassword(email: string, password: string) {
    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw createAppError(error.message, error.status || 401);
    }

    return {
      session: data.session,
      user: data.user,
    };
  },

  /**
   * FLOW 3 — Google OAuth. Detect new vs existing user for onboarding routing.
   */
  async loginWithGoogle(idToken: string) {
    const { data, error } = await supabaseAdmin.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });

    if (error) {
      throw createAppError(error.message, error.status || 401);
    }

    const isNewUser = !data.user?.user_metadata?.role;

    return {
      session: data.session,
      user: data.user,
      isNewUser,
    };
  },

  /**
   * FLOW 5 — Refresh JWT pair.
   */
  async refreshSession(refreshToken: string) {
    const { data, error } = await supabaseAdmin.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      throw createAppError(error.message, error.status || 401);
    }

    return {
      session: data.session,
      user: data.user,
    };
  },

  /**
   * FLOW 5 — Logout. Invalidates the user's session server-side.
   */
  async logoutUser(userId: string) {
    const { error } = await supabaseAdmin.auth.admin.signOut(userId);
    if (error) {
      // Some Supabase versions don't support admin signOut – fallback gracefully
      logger.warn('Server-side signOut warning', { error: error.message });
    }
    return { message: 'Logged out successfully' };
  },

  /**
   * Forgot password — triggers Supabase password reset email.
   */
  async forgotPassword(email: string) {
    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
      redirectTo: 'collabhub://reset-password',
    });

    if (error) {
      // Don't leak whether the email exists
      logger.error('Password reset error', { error: error.message });
    }

    // Always return success to prevent email enumeration
    return { message: 'If an account exists with this email, a reset link has been sent.' };
  },

  /**
   * Reset password — updates the user's password using their access token.
   */
  async resetPassword(accessToken: string, newPassword: string) {
    // Use the user's token to update their own password
    const { data: { user }, error: getUserError } = await supabaseAdmin.auth.getUser(accessToken);
    if (getUserError || !user) {
      throw createAppError('Invalid or expired reset token', 401);
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password: newPassword,
    });

    if (error) {
      throw createAppError(error.message, error.status || 500);
    }

    return { message: 'Password updated successfully' };
  },

  /**
   * GET /me — returns the current user's profile + role-specific profile.
   */
  async getCurrentUser(userId: string) {
    // Fetch base profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw createAppError('User profile not found', 404);
    }

    // Fetch role-specific profile
    let roleProfile = null;
    if (profile.role === 'influencer') {
      const { data } = await supabaseAdmin
        .from('influencer_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      roleProfile = data;
    } else if (profile.role === 'brand') {
      const { data } = await supabaseAdmin
        .from('brand_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      roleProfile = data;
    }

    return {
      ...profile,
      roleProfile,
      isOnboarded: profile.onboarding_completed ?? false,
    };
  },
};
