/**
 * Auth Store — Zustand store with SecureStore-persisted sessions.
 * Manages user, session, role, onboarding state, and auth actions.
 */

import { create } from 'zustand';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import { api } from '../services/api';

export type UserRole = 'influencer' | 'brand' | 'admin';

export interface InfluencerRoleProfile {
  niches?: string[];
  total_followers?: number;
  rating?: number;
  total_campaigns_completed?: number;
  total_earnings?: number;
  [key: string]: unknown;
}

export interface BrandRoleProfile {
  company_name?: string;
  industry?: string;
  website?: string;
  [key: string]: unknown;
}

export type RoleProfile = InfluencerRoleProfile | BrandRoleProfile | Record<string, unknown>;

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  avatar_url: string | null;
  is_verified: boolean;
  onboarding_completed: boolean;
  roleProfile: RoleProfile | null;
  // Allow additional API-shaped fields without strict typing.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

interface AuthState {
  user: SupabaseUser | null;
  session: Session | null;
  userProfile: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isOnboarded: boolean;

  // Actions
  setSession: (session: Session | null) => void;
  setUserProfile: (profile: UserProfile | null) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  hydrateSession: () => Promise<void>;
  fetchUserProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  userProfile: null,
  role: null,
  isLoading: true,
  isOnboarded: false,

  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      role: ((session?.user?.user_metadata?.role as UserRole | undefined) ?? null),
    }),

  setUserProfile: (profile) =>
    set({
      userProfile: profile,
      role: profile?.role ?? null,
      isOnboarded: profile?.onboarding_completed ?? false,
    }),

  signIn: async (email, password) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      set({
        session: data.session,
        user: data.user,
        role: ((data.user?.user_metadata?.role as UserRole | undefined) ?? null),
      });
      await get().fetchUserProfile();
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await supabase.auth.signOut();
    } finally {
      set({
        session: null,
        user: null,
        userProfile: null,
        role: null,
        isOnboarded: false,
        isLoading: false,
      });
    }
  },

  refreshSession: async () => {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) {
      console.warn('Session refresh failed:', error.message);
      await get().signOut();
      return;
    }
    set({
      session: data.session,
      user: data.user,
    });
  },

  updateProfile: (updates) => {
    const current = get().userProfile;
    if (current) {
      const updated = { ...current, ...updates };
      set({
        userProfile: updated,
        isOnboarded: updated.onboarding_completed ?? false,
      });
    }
  },

  hydrateSession: async () => {
    set({ isLoading: true });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        set({
          session,
          user: session.user,
          role: ((session.user?.user_metadata?.role as UserRole | undefined) ?? null),
        });
        await get().fetchUserProfile();
      }
    } catch (e) {
      console.warn('Session hydration failed:', e);
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUserProfile: async () => {
    try {
      const { data } = await api.get('/auth/me');
      const profile = data.data as UserProfile;
      set({
        userProfile: profile,
        role: profile.role,
        isOnboarded: profile.onboarding_completed ?? false,
      });
    } catch (e) {
      console.warn('Failed to fetch user profile:', e);
    }
  },
}));

// Auto-refresh: listen for Supabase session changes
supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.getState().setSession(session);
});
