import { Request, Response, NextFunction } from 'express';

/** GET /api/v1/messages/conversations */
export async function listConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: List user's conversations
    res.json({ data: [], total: 0 });
  } catch (err) { next(err); }
}

/** GET /api/v1/messages/conversations/:id */
export async function getConversation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Fetch messages in a conversation
    res.json({ data: null });
  } catch (err) { next(err); }
}

/** POST /api/v1/messages/conversations */
export async function createConversation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Create a new conversation thread
    res.status(201).json({ message: 'Conversation created' });
  } catch (err) { next(err); }
}

/** POST /api/v1/messages/conversations/:id/messages */
export async function sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Send message in conversation (also triggers Supabase Realtime broadcast)
    res.status(201).json({ message: 'Message sent' });
  } catch (err) { next(err); }
}

/** PATCH /api/v1/messages/conversations/:id/read */
export async function markAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Mark all messages in conversation as read
    res.json({ message: 'Marked as read' });
  } catch (err) { next(err); }
}
