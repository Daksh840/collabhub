/**
 * Campaign — a brand's influencer-marketing campaign with deliverables and budget.
 */

import { ContentCategory, SocialPlatform } from './influencer';

export enum CampaignStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum CampaignType {
  SPONSORED_POST = 'sponsored_post',
  PRODUCT_REVIEW = 'product_review',
  GIVEAWAY = 'giveaway',
  BRAND_AMBASSADOR = 'brand_ambassador',
  AFFILIATE = 'affiliate',
  UGC = 'ugc',
}

export interface CampaignDeliverable {
  platform: SocialPlatform;
  contentType: 'post' | 'story' | 'reel' | 'video' | 'live';
  quantity: number;
  description: string;
}

export interface CampaignBudget {
  /** Total budget in cents */
  totalBudget: number;
  /** Per-influencer budget cap in cents */
  perInfluencerBudget: number;
  currency: string;
}

export interface CampaignRequirements {
  minFollowers: number;
  maxFollowers: number;
  categories: ContentCategory[];
  platforms: SocialPlatform[];
  locations: string[];
  languages: string[];
  minEngagementRate: number;
  /** Age range of influencer audiences the brand wants to target */
  targetAudienceAgeRange: { min: number; max: number } | null;
}

export interface Campaign {
  id: string;
  brandId: string;
  title: string;
  description: string;
  type: CampaignType;
  status: CampaignStatus;
  deliverables: CampaignDeliverable[];
  budget: CampaignBudget;
  requirements: CampaignRequirements;
  /** Cover image for the campaign listing */
  coverImageUrl: string | null;
  applicationDeadline: string;
  startDate: string;
  endDate: string;
  /** Number of influencer slots available */
  maxInfluencers: number;
  /** Current count of accepted influencers */
  acceptedInfluencers: number;
  createdAt: string;
  updatedAt: string;
}
