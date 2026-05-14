/**
 * Notifications service — push notifications + in-app notification history.
 */

import { supabaseAdmin } from '../config/supabase';
import { NotificationType } from '@collab-hub/shared-types';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { Resend } from 'resend';

// Initialize Expo Push SDK
const expo = new Expo();

// Initialize Resend
const resendKey = process.env.RESEND_API_KEY as string;
const resend = new Resend(resendKey);

export const notificationsService = {
  /**
   * List notifications for the user
   */
  async listNotifications(userId: string, page: number = 1, pageSize: number = 20) {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabaseAdmin
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw createAppError(`Failed to fetch notifications: ${error.message}`, 500);
    }

    // Also get unread count
    const { count: unreadCount } = await supabaseAdmin
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    return {
      data,
      total: count || 0,
      unreadCount: unreadCount || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize)
    };
  },

  /**
   * Internal template builder for the 13 required notification types
   */
  _buildTemplate(type: NotificationType, data: any): { title: string, body: string, emailHtml?: string } {
    switch(type) {
      case NotificationType.APPLICATION_RECEIVED:
        return { title: 'New Application', body: `Someone applied to your campaign: ${data?.campaignTitle}` };
      case NotificationType.APPLICATION_SHORTLISTED:
        return { title: 'Application Update', body: `You've been shortlisted for ${data?.campaignTitle}!` };
      case NotificationType.APPLICATION_ACCEPTED:
        return { title: 'Application Accepted', body: `Congratulations! You got the collab for ${data?.campaignTitle}` };
      case NotificationType.APPLICATION_REJECTED:
        return { title: 'Application Update', body: `Update on your application for ${data?.campaignTitle}` };
      case NotificationType.CONTRACT_SENT:
        return { 
          title: 'Contract Ready', 
          body: `A contract is ready for your review: ${data?.campaignTitle}`,
          emailHtml: `<p>A contract is ready for your review for the campaign <strong>${data?.campaignTitle}</strong>.</p><p><a href="${process.env.WEB_URL}/contracts/${data?.contractId}">View Contract</a></p>`
        };
      case NotificationType.CONTRACT_SIGNED_BY_INFLUENCER:
        return { title: 'Contract Signed', body: `The influencer signed the contract for ${data?.campaignTitle}` };
      case NotificationType.CONTRACT_FULLY_SIGNED:
        return { 
          title: 'Contract Active', 
          body: `Contract active! Payment is in escrow for ${data?.campaignTitle}`,
          emailHtml: `<p>Contract is now fully active for <strong>${data?.campaignTitle}</strong>. Payment has been secured in escrow.</p>`
        };
      case NotificationType.PAYMENT_ESCROWED:
        return { title: 'Payment Secured', body: `Payment secured in escrow for ${data?.campaignTitle}` };
      case NotificationType.PAYMENT_RELEASED:
        return { 
          title: 'Payment Released', 
          body: `Your payment is on its way for ${data?.campaignTitle}!`,
          emailHtml: `<p>Great news! Your payment of ${data?.amount} for <strong>${data?.campaignTitle}</strong> has been released to your connected account.</p>`
        };
      case NotificationType.NEW_MESSAGE:
        return { title: `New message from ${data?.senderName || 'someone'}`, body: data?.messagePreview || 'You have a new message' };
      case NotificationType.CAMPAIGN_EXPIRING:
        return { title: 'Campaign Expiring Soon', body: `Your campaign "${data?.campaignTitle}" closes in 48 hours` };
      case NotificationType.REVIEW_REQUEST:
        return { title: 'Review Request', body: `How was your collaboration with ${data?.otherPartyName}?` };
      case NotificationType.PRO_EXPIRING:
        return { title: 'Pro Plan Expiring', body: `Your Pro plan expires in 3 days` };
      default:
        return { title: 'Notification', body: 'You have a new notification' };
    }
  },

  /**
   * Send a notification (creates DB record, sends Expo push, and optional Resend email)
   */
  async notify(userId: string, type: NotificationType, data: any = {}) {
    // 1. Build template
    const template = this._buildTemplate(type, data);

    // 2. Create DB record for in-app history
    const { data: notification, error } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title: template.title,
        body: template.body,
        data: data || {},
        is_read: false
      })
      .select()
      .single();

    if (error) {
       logger.error('Failed to insert notification into DB', { error });
    }

    // 3. Send Push via Expo
    await this._sendExpoPush(userId, template.title, template.body, { type, ...data });

    // 4. Send Email via Resend if emailHtml is present
    if (template.emailHtml) {
      await this._sendResendEmail(userId, template.title, template.emailHtml);
    }

    return notification;
  },

  async _sendExpoPush(userId: string, title: string, body: string, data: any) {
    try {
      const { data: tokens } = await supabaseAdmin
        .from('user_push_tokens')
        .select('token')
        .eq('user_id', userId);

      if (!tokens || tokens.length === 0) return;

      const messages: ExpoPushMessage[] = [];
      for (const pushToken of tokens) {
        if (!Expo.isExpoPushToken(pushToken.token)) continue;
        
        messages.push({
          to: pushToken.token,
          sound: 'default',
          title,
          body,
          data,
        });
      }

      const chunks = expo.chunkPushNotifications(messages);
      for (const chunk of chunks) {
        await expo.sendPushNotificationsAsync(chunk);
      }
    } catch (e) {
      logger.error('Expo push error', { error: e });
    }
  },

  async _sendResendEmail(userId: string, subject: string, html: string) {
    try {
      if (!process.env.RESEND_API_KEY) return;

      const { data: user } = await supabaseAdmin
        .from('users')
        .select('email, first_name')
        .eq('id', userId)
        .single();

      if (!user?.email) return;

      await resend.emails.send({
        from: 'CollabHub <notifications@collabhub.app>',
        to: user.email,
        subject,
        html,
      });
    } catch (e) {
      logger.error('Resend email error', { error: e });
    }
  },

  /**
   * Mark a specific notification as read
   */
  async markAsRead(notificationId: string, userId: string) {
    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);

    if (error) {
      throw createAppError(`Failed to mark read: ${error.message}`, 500);
    }
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string) {
    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      throw createAppError(`Failed to mark all read: ${error.message}`, 500);
    }
  },

  /**
   * Register a device push token for the user
   * (If using OneSignal, this maps the device subscription ID to our user ID)
   */
  async registerPushToken(userId: string, pushToken: string, platform: string) {
    // This maintains a simple token registry.
    // In a full implementation, you'd handle token expiration & uniqueness per device.
    const { error } = await supabaseAdmin
      .from('user_push_tokens')
      .upsert({
        user_id: userId,
        token: pushToken,
        platform,
        last_used_at: new Date().toISOString()
      }, { onConflict: 'token' });

    if (error) {
      // Create table if it doesn't exist yet for the MVP
      logger.warn('Push token tracking table might not exist yet', { error: error.message });
    }
  }
};
