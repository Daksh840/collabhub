/**
 * Messages service — chat system integrating with Supabase Realtime.
 */

import { supabaseAdmin } from '../config/supabase';
import { MessageType } from '@collab-hub/shared-types';
import { createAppError } from '../middleware/errorHandler';
import { notificationsService } from './notifications.service';
import { NotificationType } from '@collab-hub/shared-types';

export const messagesService = {
  /**
   * Verify a user is part of a conversation
   */
  async _verifyParticipant(conversationId: string, userId: string) {
    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select('id')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw createAppError('Not authorized for this conversation', 403);
    }
    return true;
  },

  /**
   * List all conversations for the calling user, with last message
   */
  async listConversations(userId: string) {
    // We join through the participants table to get the user's conversations
    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select(`
        conversation_id,
        unread_count,
        last_read_at,
        conversations (*, campaign:campaigns(id, title), messages:messages(*))
      `)
      .eq('user_id', userId)
      .order('last_updated_at', { foreignTable: 'conversations', ascending: false });

    if (error) {
      throw createAppError(`Failed to load conversations: ${error.message}`, 500);
    }

    // Transform and map to get just the conversation data we want
    return data.map((p: any) => ({
      ...p.conversations,
      unreadCount: p.unread_count,
      lastReadAt: p.last_read_at,
      // Just extract the most recent message because PostgREST returned an array of messages
      lastMessage: p.conversations.messages?.sort((a: any, b: any) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0]
    }));
  },

  /**
   * Get messages for a specific conversation with pagination
   */
  async getConversationMessages(conversationId: string, userId: string, page: number = 1, limit: number = 50) {
    await this._verifyParticipant(conversationId, userId);

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error } = await supabaseAdmin
      .from('messages')
      .select('*, sender:users(first_name, last_name, avatar_url, role)')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw createAppError(`Failed to load messages: ${error.message}`, 500);
    }

    return data;
  },

  /**
   * Get or Create a conversation for an application.
   * Ensures 1-to-1 conversation scoping for accepted applications.
   */
  async getOrCreateConversation(applicationId: string, creatorId: string) {
    // 1. Get application details
    const { data: app, error: appErr } = await supabaseAdmin
      .from('applications')
      .select('influencer_id, campaigns(id, title, brand_id)')
      .eq('id', applicationId)
      .single();

    if (appErr || !app) throw createAppError('Application not found', 404);

    const campaignId = (app.campaigns as any).id;
    const title = (app.campaigns as any).title;
    const participantIds = [(app.campaigns as any).brand_id, app.influencer_id];

    // 2. Check if conversation already exists for this application
    const { data: existingConv } = await supabaseAdmin
      .from('conversations')
      .select('*')
      .eq('application_id', applicationId)
      .single();

    if (existingConv) {
      return existingConv;
    }

    // 3. Create conversation
    const { data: conv, error: convErr } = await supabaseAdmin
      .from('conversations')
      .insert({
        application_id: applicationId,
        campaign_id: campaignId,
        title,
        last_message_at: new Date().toISOString()
      })
      .select()
      .single();

    if (convErr || !conv) {
      throw createAppError(`Failed to create conversation: ${convErr?.message}`, 500);
    }

    // 4. Add participants
    const participantsData = participantIds.map(uid => ({
      conversation_id: conv.id,
      user_id: uid,
      unread_count: 0,
    }));

    const { error: partErr } = await supabaseAdmin
      .from('conversation_participants')
      .insert(participantsData);

    if (partErr) {
      await supabaseAdmin.from('conversations').delete().eq('id', conv.id);
      throw createAppError(`Failed to add participants: ${partErr.message}`, 500);
    }

    // 5. System message acknowledging creation
    await this.sendMessage(conv.id, creatorId, `Conversation created for ${title}.`, MessageType.SYSTEM);

    return conv;
  },

  /**
   * Send a message to a conversation
   */
  async sendMessage(conversationId: string, senderId: string, content: string, type: MessageType = MessageType.TEXT, fileUrl?: string) {
    // Skip verification for SYSTEM messages originating from our server, but enforce for users
    if (type !== MessageType.SYSTEM) {
       await this._verifyParticipant(conversationId, senderId);
    }

    // Insert the message
    const { data: message, error: msgErr } = await supabaseAdmin
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content,
        type,
        file_url: fileUrl,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (msgErr || !message) {
      throw createAppError(`Failed to send message: ${msgErr?.message}`, 500);
    }

    // Update conversation last_updated_at 
    await supabaseAdmin
      .from('conversations')
      .update({ last_updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    // Increment unread counts for all OTHER participants via an RPC or query
    // This triggers push notifications downstream (handled by DB trigger or separate service call)
    await this._incrementUnreadCounts(conversationId, senderId);

    // Send NEW_MESSAGE push notification to other participants
    if (type !== MessageType.SYSTEM) {
      const { data: participants } = await supabaseAdmin
        .from('conversation_participants')
        .select('user_id')
        .eq('conversation_id', conversationId);

      if (participants) {
        const { data: senderProfile } = await supabaseAdmin
          .from('profiles')
          .select('first_name')
          .eq('id', senderId)
          .single();

        for (const p of participants) {
          if (p.user_id !== senderId) {
            await notificationsService.notify(p.user_id, NotificationType.NEW_MESSAGE, {
              conversationId,
              senderName: senderProfile?.first_name || 'Someone',
              messagePreview: content.substring(0, 100)
            });
          }
        }
      }
    }

    return message;
  },

  /**
   * Helper to increment unread counts
   */
  async _incrementUnreadCounts(conversationId: string, excludeUserId: string) {
    // In a real production app, this is best handled in a Supabase Postgres function (RPC)
    // for atomicity. For Node execution:
    
    // Fetch participants
    const { data: participants } = await supabaseAdmin
      .from('conversation_participants')
      .select('id, user_id, unread_count')
      .eq('conversation_id', conversationId);

    if (participants) {
      for (const p of participants) {
        if (p.user_id !== excludeUserId) {
          await supabaseAdmin
            .from('conversation_participants')
            .update({ unread_count: (p.unread_count || 0) + 1 })
            .eq('id', p.id);
        }
      }
    }
  },

  /**
   * Mark a conversation as read (reset unread count)
   */
  async markAsRead(conversationId: string, userId: string) {
    const { error } = await supabaseAdmin
      .from('conversation_participants')
      .update({ 
        unread_count: 0, 
        last_read_at: new Date().toISOString() 
      })
      .eq('conversation_id', conversationId)
      .eq('user_id', userId);

    if (error) {
      throw createAppError(`Failed to mark read: ${error.message}`, 500);
    }
  },

  /**
   * Upload an attachment to Supabase Storage
   */
  async uploadAttachment(file: Express.Multer.File) {
    const fileExt = file.originalname.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `attachments/${fileName}`;

    const { error } = await supabaseAdmin.storage
      .from('chat_attachments')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
      });

    if (error) {
      throw createAppError(`Failed to upload attachment: ${error.message}`, 500);
    }

    const { data } = supabaseAdmin.storage
      .from('chat_attachments')
      .getPublicUrl(filePath);

    return {
      url: data.publicUrl,
      type: file.mimetype,
      size: file.size,
    };
  }
};
