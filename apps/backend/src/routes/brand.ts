import { Router } from 'express';
import { getProfile, updateProfile, getDashboard } from '../controllers/brand.controller';
import { authenticate, requireRole } from '../middleware/auth';

export const brandRouter: Router = Router();

// All brand routes require authentication and the 'brand' role
brandRouter.use(authenticate);
brandRouter.use(requireRole('brand'));

brandRouter.get('/profile', getProfile);
brandRouter.put('/profile', updateProfile);
brandRouter.get('/dashboard', getDashboard);
