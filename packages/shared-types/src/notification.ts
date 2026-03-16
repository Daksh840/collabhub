/**
 * Notification — push + in-app notifications.
 * Delivered via Expo Notifications / OneSignal and stored in Supabase for in-app display.
 */

export enum NotificationType {
  CAMPAIGN_INVITE = 'campaign_invite',
  APPLICATION_RECEIVED = 'application_received',
  APPLICATION_ACCEPTED = 'application_accepted',
  APPLICATION_REJECTED = 'application_rejected',
  CONTRACT_CREATED = 'contract_created',
  MILESTONE_DUE = 'milestone_due',
  MILESTONE_COMPLETED = 'milestone_completed',
  PAYMENT_RECEIVED = 'payment_received',
  PAYMENT_RELEASED = 'payment_released',
  NEW_MESSAGE = 'new_message',
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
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
