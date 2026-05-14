/**
 * Influencer profile — extends the base user with social-media-specific data.
 * Connected social accounts, audience demographics, and niche categories.
 */

export enum SocialPlatform {
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
  YOUTUBE = 'youtube',
}

export enum InfluencerTier {
  /** 1K – 10K followers */
  NANO = 'nano',
  /** 10K – 50K followers */
  MICRO = 'micro',
  /** 50K – 500K followers */
  MID = 'mid',
}

export enum ContentCategory {
  FASHION = 'fashion',
  BEAUTY = 'beauty',
  FITNESS = 'fitness',
  FOOD = 'food',
  TRAVEL = 'travel',
  TECH = 'tech',
  LIFESTYLE = 'lifestyle',
  GAMING = 'gaming',
  EDUCATION = 'education',
  FINANCE = 'finance',
  ENTERTAINMENT = 'entertainment',
  HEALTH = 'health',
  PARENTING = 'parenting',
  PETS = 'pets',
  OTHER = 'other',
}

export interface SocialAccount {
  platform: SocialPlatform;
  username: string;
  profileUrl: string;
  followersCount: number;
  engagementRate: number;
  isVerified: boolean;
  connectedAt: string;
}

export interface AudienceDemographics {
  /** Percentage breakdown by age range, e.g. { "18-24": 35, "25-34": 45 } */
  ageRanges: Record<string, number>;
  /** Percentage breakdown by gender */
  genderSplit: Record<string, number>;
  /** Top countries by audience %, e.g. { "US": 40, "UK": 15 } */
  topCountries: Record<string, number>;
  /** Top cities by audience % */
  topCities: Record<string, number>;
}

export interface Influencer {
  id: string;
  userId: string;
  tier: InfluencerTier;
  categories: ContentCategory[];
  socialAccounts: SocialAccount[];
  audienceDemographics: AudienceDemographics | null;
  /** AI-generated media kit document URL (stored in Supabase Storage) */
  mediaKitUrl: string | null;
  /** Minimum fee the influencer will accept per post (in cents) */
  minimumRatePerPost: number | null;
  /** Location for geo-targeted campaigns */
  location: string | null;
  languages: string[];
  /** Overall AI-computed match score (0–100) used for ranking */
  aiMatchScore: number | null;
  isAvailableForWork: boolean;
  createdAt: string;
  updatedAt: string;
}
