import { Request, Response, NextFunction } from 'express';

/** POST /api/v1/auth/register */
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement user registration via Supabase Auth
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) { next(err); }
}

/** POST /api/v1/auth/login */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement email/password login
    res.json({ message: 'Login successful' });
  } catch (err) { next(err); }
}

/** POST /api/v1/auth/login/otp */
export async function loginWithOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement phone OTP login via Supabase
    res.json({ message: 'OTP sent' });
  } catch (err) { next(err); }
}

/** POST /api/v1/auth/login/google */
export async function loginWithGoogle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement Google OAuth via Supabase
    res.json({ message: 'Google login initiated' });
  } catch (err) { next(err); }
}

/** POST /api/v1/auth/logout */
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement logout / session invalidation
    res.json({ message: 'Logged out' });
  } catch (err) { next(err); }
}

/** POST /api/v1/auth/refresh */
export async function refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // TODO: Implement token refresh
    res.json({ message: 'Token refreshed' });
  } catch (err) { next(err); }
}
