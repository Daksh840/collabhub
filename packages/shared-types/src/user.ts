/**
 * Base user interface — common fields shared by all user roles.
 * Auth is handled by Supabase; `authId` links to the Supabase Auth user.
 */

export enum UserRole {
  INFLUENCER = 'influencer',
  BRAND = 'brand',
  AGENCY = 'agency',
  ADMIN = 'admin',
}

export enum AccountStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DEACTIVATED = 'deactivated',
  PENDING_VERIFICATION = 'pending_verification',
}

export enum OnboardingStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

export interface User {
  id: string;
  authId: string;
  email: string;
  phone: string | null;
  role: UserRole;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  status: AccountStatus;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isOnboarded: boolean;
  onboardingStatus: OnboardingStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

