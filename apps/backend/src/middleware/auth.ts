/**
 * Authentication middleware.
 * Verifies Supabase JWT from the Authorization header and attaches user info to req.
 * Includes role-based access control via requireRole factory.
 */

import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../config/supabase';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  userRole?: string;
}

/**
 * Verify Supabase JWT and attach userId, userEmail, userRole to the request.
 */
export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      res.status(401).json({ error: 'Missing authentication token' });
      return;
    }

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }

    req.userId = user.id;
    req.userEmail = user.email;

    // Prefer JWT metadata role, but fall back to DB lookup
    let role = user.user_metadata?.role as string | undefined;
    if (!role) {
      const { data: dbUser } = await supabaseAdmin
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      role = dbUser?.role || undefined;
    }
    req.userRole = role;

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Role guard factory — restricts route access to specific roles.
 * Usage: router.get('/admin', authenticate, requireRole('admin'), handler)
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.userRole || !allowedRoles.includes(req.userRole)) {
      res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
      });
      return;
    }
    next();
  };
}
