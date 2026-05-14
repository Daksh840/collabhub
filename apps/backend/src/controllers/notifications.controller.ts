import { Request, Response, NextFunction } from 'express';
import { notificationsService } from '../services/notifications.service';
import { AuthenticatedRequest } from '../middleware/auth';

/** GET /api/v1/notifications */
export async function listNotifications(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;

    const notifications = await notificationsService.listNotifications(userId, page, pageSize);
    res.json(notifications);
  } catch (err) { 
    next(err); 
  }
}

/** PATCH /api/v1/notifications/:id/read */
export async function markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    await notificationsService.markAsRead(id as string, userId);
    res.json({ message: 'Notification marked as read' });
  } catch (err) { 
    next(err); 
  }
}

/** PATCH /api/v1/notifications/read-all */
export async function markAllAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;

    await notificationsService.markAllAsRead(userId);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) { 
    next(err); 
  }
}

/** POST /api/v1/notifications/register-token */
export async function registerPushToken(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const { token, platform } = req.body;

    if (!token) {
      res.status(400).json({ error: 'Push token is required' });
      return;
    }

    await notificationsService.registerPushToken(userId, token, platform || 'unknown');
    res.json({ message: 'Push token registered successfully' });
  } catch (err) { 
    next(err); 
  }
}
