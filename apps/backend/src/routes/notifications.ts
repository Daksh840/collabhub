import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as notificationsController from '../controllers/notifications.controller';

export const notificationsRouter = Router();

notificationsRouter.get('/', authenticate, notificationsController.listNotifications);
notificationsRouter.patch('/:id/read', authenticate, notificationsController.markAsRead);
notificationsRouter.patch('/read-all', authenticate, notificationsController.markAllAsRead);
notificationsRouter.post('/register-token', authenticate, notificationsController.registerPushToken);
