/**
 * Brand / Agency profile — the entity that creates campaigns and hires influencers.
 */

export enum CompanySize {
  STARTUP = 'startup',
  SMALL = 'small',
  MEDIUM = 'medium',
  LARGE = 'large',
  ENTERPRISE = 'enterprise',
}

export enum IndustryVertical {
  ECOMMERCE = 'ecommerce',
  SAAS = 'saas',
  CONSUMER_GOODS = 'consumer_goods',
  FOOD_BEVERAGE = 'food_beverage',
  HEALTH_WELLNESS = 'health_wellness',
  FASHION_APPAREL = 'fashion_apparel',
  BEAUTY_COSMETICS = 'beauty_cosmetics',
  ENTERTAINMENT = 'entertainment',
  TRAVEL_HOSPITALITY = 'travel_hospitality',
  FINANCE = 'finance',
  EDUCATION = 'education',
  TECHNOLOGY = 'technology',
  OTHER = 'other',
}

export interface Brand {
  id: string;
  userId: string;
  companyName: string;
  companySize: CompanySize;
  industry: IndustryVertical;
  websiteUrl: string | null;
  logoUrl: string | null;
  description: string | null;
  /** Stripe Connect account ID for receiving invoices and making payouts */
  stripeAccountId: string | null;
  isStripeVerified: boolean;
  /** Total campaigns launched to date */
  totalCampaigns: number;
  /** Average rating from influencers (1–5) */
  averageRating: number | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}
