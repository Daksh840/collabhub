import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as usersController from '../controllers/users.controller';

export const usersRouter = Router();

usersRouter.get('/me', authenticate, usersController.getCurrentUser);
usersRouter.put('/me', authenticate, usersController.updateProfile);
usersRouter.patch('/me', authenticate, usersController.updateProfile);
usersRouter.get('/me/influencer', authenticate, usersController.getInfluencerProfile);
usersRouter.put('/me/influencer', authenticate, usersController.updateInfluencerProfile);
usersRouter.patch('/me/influencer', authenticate, usersController.updateInfluencerProfile);
usersRouter.get('/me/brand', authenticate, usersController.getBrandProfile);
usersRouter.put('/me/brand', authenticate, usersController.updateBrandProfile);
usersRouter.patch('/me/brand', authenticate, usersController.updateBrandProfile);
usersRouter.get('/:id', usersController.getUserById);
