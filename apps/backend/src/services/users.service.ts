/**
 * Users service — business logic for user profiles and roles.
 */

import { supabaseAdmin } from '../config/supabase';
import { UserRole } from '@collab-hub/shared-types';
import { createAppError } from '../middleware/errorHandler';

export const usersService = {
  /**
   * Get current user's base profile from 'users' table
   */
  async getCurrentUser(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('auth_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('User profile not found', 404);
    }
    return data;
  },

  /**
   * Update current user's base profile
   */
  async updateProfile(userId: string, updateData: any) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .update(updateData)
      .eq('auth_id', userId)
      .select()
      .single();

    if (error) {
      throw createAppError(`Failed to update profile: ${error.message}`, 500);
    }
    return data;
  },

  /**
   * Get influencer-specific profile data
   */
  async getInfluencerProfile(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('influencers')
      .select('*, user:users(*)')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Influencer profile not found', 404);
    }
    return data;
  },

  /**
   * Update influencer-specific profile data
   */
  async updateInfluencerProfile(userId: string, updateData: any) {
    const { data, error } = await supabaseAdmin
      .from('influencers')
      .update(updateData)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw createAppError(`Failed to update influencer profile: ${error.message}`, 500);
    }
    return data;
  },

  /**
   * Get brand-specific profile data
   */
  async getBrandProfile(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('brands')
      .select('*, user:users(*)')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Brand profile not found', 404);
    }
    return data;
  },

  /**
   * Update brand-specific profile data
   */
  async updateBrandProfile(userId: string, updateData: any) {
    const { data, error } = await supabaseAdmin
      .from('brands')
      .update(updateData)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw createAppError(`Failed to update brand profile: ${error.message}`, 500);
    }
    return data;
  },

  /**
   * Get public user profile by ID
   */
  async getUserById(userId: string) {
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('first_name, last_name, display_name, avatar_url, role, status')
      .eq('auth_id', userId)
      .single();

    if (userError || !user) {
      throw createAppError('User not found', 404);
    }

    let roleProfile = null;
    
    // Fetch public role-specific data if needed
    if (user.role === UserRole.INFLUENCER) {
      const { data } = await supabaseAdmin
        .from('influencers')
        .select('bio, follower_count, platforms, categories, tier')
        .eq('user_id', userId)
        .single();
      roleProfile = data;
    } else if (user.role === UserRole.BRAND) {
      const { data } = await supabaseAdmin
        .from('brands')
        .select('company_name, company_size, industry, website_url, logo_url')
        .eq('user_id', userId)
        .single();
      roleProfile = data;
    }

    return { ...user, profile: roleProfile };
  }
};
