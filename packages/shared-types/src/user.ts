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
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}
