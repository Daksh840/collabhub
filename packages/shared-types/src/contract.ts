/**
 * Contract — the binding agreement between a brand and influencer for a campaign.
 * Created when an application is accepted; tracks deliverables and milestones.
 */

export enum ContractStatus {
  PENDING_SIGNATURE = 'pending_signature',
  ACTIVE = 'active',
  IN_REVIEW = 'in_review',
  COMPLETED = 'completed',
  DISPUTED = 'disputed',
  TERMINATED = 'terminated',
}

export interface ContractMilestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  /** Payout amount for this milestone in cents */
  payoutAmount: number;
  isCompleted: boolean;
  completedAt: string | null;
  /** URL to the submitted deliverable (Supabase Storage) */
  deliverableUrl: string | null;
}

export interface Contract {
  id: string;
  campaignId: string;
  applicationId: string;
  brandId: string;
  influencerId: string;
  status: ContractStatus;
  /** Agreed-upon total compensation in cents */
  totalAmount: number;
  currency: string;
  milestones: ContractMilestone[];
  /** Terms and conditions text or document URL */
  termsUrl: string | null;
  signedByBrandAt: string | null;
  signedByInfluencerAt: string | null;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}
