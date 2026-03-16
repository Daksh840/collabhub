import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as messagesController from '../controllers/messages.controller';

export const messagesRouter = Router();

messagesRouter.get('/conversations', authenticate, messagesController.listConversations);
messagesRouter.get('/conversations/:id', authenticate, messagesController.getConversation);
messagesRouter.post('/conversations', authenticate, messagesController.createConversation);
messagesRouter.post('/conversations/:id/messages', authenticate, messagesController.sendMessage);
messagesRouter.patch('/conversations/:id/read', authenticate, messagesController.markAsRead);
