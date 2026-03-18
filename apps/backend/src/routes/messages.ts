import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth';
import * as messagesController from '../controllers/messages.controller';

const upload = multer({ storage: multer.memoryStorage() });

export const messagesRouter = Router();

messagesRouter.get('/conversations', authenticate, messagesController.listConversations);
messagesRouter.get('/conversations/:id', authenticate, messagesController.getConversationMessages);
messagesRouter.post('/conversations', authenticate, messagesController.getOrCreateConversation);
messagesRouter.post('/conversations/:id/messages', authenticate, messagesController.sendMessage);
messagesRouter.patch('/conversations/:id/read', authenticate, messagesController.markAsRead);
messagesRouter.post('/attachments', authenticate, upload.single('file'), messagesController.uploadAttachment);
