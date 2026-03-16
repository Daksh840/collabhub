/**
 * Application — an influencer's application/proposal to join a campaign.
 */

export enum ApplicationStatus {
  PENDING = 'pending',
  SHORTLISTED = 'shortlisted',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  WITHDRAWN = 'withdrawn',
}

export interface Application {
  id: string;
  campaignId: string;
  influencerId: string;
  status: ApplicationStatus;
  /** Influencer's pitch / cover letter */
  coverLetter: string;
  /** Proposed rate in cents */
  proposedRate: number;
  /** AI-computed relevance score for this campaign–influencer pair (0–100) */
  aiRelevanceScore: number | null;
  /** Links to past work or portfolio pieces */
  portfolioLinks: string[];
  /** Brand's internal notes (not visible to influencer) */
  brandNotes: string | null;
  appliedAt: string;
  reviewedAt: string | null;
  updatedAt: string;
}
