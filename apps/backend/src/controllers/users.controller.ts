import { Request, Response, NextFunction } from 'express';
import { usersService } from '../services/users.service';
import { AuthenticatedRequest } from '../middleware/auth';

/** GET /api/v1/users/me */
export async function getCurrentUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const user = await usersService.getCurrentUser(userId);
    res.json({ data: user });
  } catch (err) { 
    next(err); 
  }
}

/** PUT /api/v1/users/me */
export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const payload = req.body;
    
    const user = await usersService.updateProfile(userId, payload);
    res.json({ message: 'Profile updated', data: user });
  } catch (err) { 
    next(err); 
  }
}

/** GET /api/v1/users/me/influencer */
export async function getInfluencerProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const profile = await usersService.getInfluencerProfile(userId);
    res.json({ data: profile });
  } catch (err) { 
    next(err); 
  }
}

/** PUT /api/v1/users/me/influencer */
export async function updateInfluencerProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const payload = req.body;
    
    const profile = await usersService.updateInfluencerProfile(userId, payload);
    res.json({ message: 'Influencer profile updated', data: profile });
  } catch (err) { 
    next(err); 
  }
}

/** GET /api/v1/users/me/brand */
export async function getBrandProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const profile = await usersService.getBrandProfile(userId);
    res.json({ data: profile });
  } catch (err) { 
    next(err); 
  }
}

/** PUT /api/v1/users/me/brand */
export async function updateBrandProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const payload = req.body;
    
    const profile = await usersService.updateBrandProfile(userId, payload);
    res.json({ message: 'Brand profile updated', data: profile });
  } catch (err) { 
    next(err); 
  }
}

/** GET /api/v1/users/:id */
export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const user = await usersService.getUserById(id as string);
    res.json({ data: user });
  } catch (err) { 
    next(err); 
  }
}
