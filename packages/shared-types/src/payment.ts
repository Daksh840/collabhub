/**
 * Payment — financial transactions processed through Stripe.
 * Supports escrow-style payouts: brand pays → held in escrow → released to influencer on milestone completion.
 */

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  HELD_IN_ESCROW = 'held_in_escrow',
  RELEASED = 'released',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  DISPUTED = 'disputed',
}

export enum PaymentType {
  ESCROW_DEPOSIT = 'escrow_deposit',
  MILESTONE_PAYOUT = 'milestone_payout',
  SUBSCRIPTION = 'subscription',
  PLATFORM_FEE = 'platform_fee',
  REFUND = 'refund',
}

export interface Payment {
  id: string;
  contractId: string | null;
  payerId: string;
  payeeId: string;
  type: PaymentType;
  status: PaymentStatus;
  /** Amount in cents */
  amount: number;
  currency: string;
  /** Platform fee deducted in cents */
  platformFee: number;
  /** Net amount after platform fee in cents */
  netAmount: number;
  /** Stripe PaymentIntent or Transfer ID */
  stripePaymentId: string | null;
  /** Stripe payout ID when funds are released to the influencer */
  stripePayoutId: string | null;
  description: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}
