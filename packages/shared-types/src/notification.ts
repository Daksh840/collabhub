/**
 * Notification — push + in-app notifications.
 * Delivered via Expo Notifications / OneSignal and stored in Supabase for in-app display.
 */

export enum NotificationType {
  APPLICATION_RECEIVED = 'application_received',
  APPLICATION_SHORTLISTED = 'application_shortlisted',
  APPLICATION_ACCEPTED = 'application_accepted',
  APPLICATION_REJECTED = 'application_rejected',
  CONTRACT_SENT = 'contract_sent',
  CONTRACT_SIGNED_BY_INFLUENCER = 'contract_signed_by_influencer',
  CONTRACT_FULLY_SIGNED = 'contract_fully_signed',
  PAYMENT_ESCROWED = 'payment_escrowed',
  PAYMENT_RELEASED = 'payment_released',
  NEW_MESSAGE = 'new_message',
  CAMPAIGN_EXPIRING = 'campaign_expiring',
  REVIEW_REQUEST = 'review_request',
  PRO_EXPIRING = 'pro_expiring',
}

export enum NotificationChannel {
  PUSH = 'push',
  IN_APP = 'in_app',
  EMAIL = 'email',
}

export interface Notification {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  /** Deep-link path to navigate to when the notification is tapped */
  actionUrl: string | null;
  /** Arbitrary metadata attached to the notification (e.g., campaignId, contractId) */
  data: Record<string, string> | null;
  channels: NotificationChannel[];
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}
