import { Request, Response, NextFunction } from 'express';
import { messagesService } from '../services/messages.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { MessageType } from '@collab-hub/shared-types';

/** GET /api/v1/messages/conversations */
export async function listConversations(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const conversations = await messagesService.listConversations(userId);
    res.json({ success: true, data: conversations });
  } catch (err) { 
    next(err); 
  }
}

/** GET /api/v1/messages/conversations/:id */
export async function getConversationMessages(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    
    // Optional pagination, defaulting to 50 msgs
    const limit = parseInt(req.query.limit as string) || 50;
    
    const messages = await messagesService.getConversationMessages(id as string, userId, 1, limit);
    res.json({ success: true, data: messages });
  } catch (err) { 
    next(err); 
  }
}

/** POST /api/v1/messages/conversations */
export async function getOrCreateConversation(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const { applicationId } = req.body;
    
    if (!applicationId) {
      res.status(400).json({ error: 'applicationId is required' });
      return;
    }

    const conversation = await messagesService.getOrCreateConversation(applicationId, userId);
    res.status(200).json({ success: true, message: 'Conversation retrieved/created', data: conversation });
  } catch (err) { 
    next(err); 
  }
}

/** POST /api/v1/messages/conversations/:id/messages */
export async function sendMessage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { content, type, fileUrl } = req.body;
    
    if (!content && !fileUrl) {
      res.status(400).json({ error: 'Message content or fileUrl is required' });
      return;
    }

    const message = await messagesService.sendMessage(
      id as string, 
      userId, 
      content as string || '', 
      type as MessageType || MessageType.TEXT, 
      fileUrl as string | undefined
    );
    res.status(201).json({ success: true, data: message });
  } catch (err) { 
    next(err); 
  }
}

/** PATCH /api/v1/messages/conversations/:id/read */
export async function markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    
    await messagesService.markAsRead(id as string, userId);
    res.json({ success: true, message: 'Conversation marked as read' });
  } catch (err) { 
    next(err); 
  }
}

/** POST /api/v1/messages/attachments */
export async function uploadAttachment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const result = await messagesService.uploadAttachment(req.file);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}
