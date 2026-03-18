/**
 * Auth controller — request validation + response formatting for all auth endpoints.
 * Uses Zod for runtime input validation.
 */

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service';
import { AuthenticatedRequest } from '../middleware/auth';

// ── Zod Schemas ────────────────────────────────────────────────────

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const signupInfluencerSchema = z.object({
  phone: z.string().min(10, 'Valid phone number is required'),
  email: z.string().email().optional(),
});

const signupBrandSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: passwordSchema,
  fullName: z.string().min(2, 'Full name is required'),
});

const verifyOtpSchema = z.object({
  phone: z.string().min(10),
  token: z.string().min(4, 'OTP code is required'),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required'),
});

const resetPasswordSchema = z.object({
  accessToken: z.string().min(1, 'Access token is required'),
  newPassword: passwordSchema,
});

const googleLoginSchema = z.object({
  idToken: z.string().min(1, 'Google ID token is required'),
});

// ── Helper ─────────────────────────────────────────────────────────

function validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const messages = result.error.errors.map((e) => e.message).join(', ');
    const err: any = new Error(messages);
    err.statusCode = 400;
    err.isOperational = true;
    throw err;
  }
  return result.data;
}

// ── Handlers ───────────────────────────────────────────────────────

/** POST /api/v1/auth/signup-influencer */
export async function signupInfluencer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone, email } = validateBody(signupInfluencerSchema, req.body);
    const result = await authService.signupInfluencer(phone, email);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/signup-brand */
export async function signupBrand(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, fullName } = validateBody(signupBrandSchema, req.body);
    const result = await authService.signupBrand(email, password, fullName);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/verify-otp */
export async function verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone, token } = validateBody(verifyOtpSchema, req.body);
    const result = await authService.verifyOtp(phone, token);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/login */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = validateBody(loginSchema, req.body);
    const result = await authService.loginWithPassword(email, password);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

const sendLoginOtpSchema = z.object({
  phone: z.string().min(10, 'Valid phone number is required'),
});

/** POST /api/v1/auth/login/otp */
export async function sendLoginOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone } = validateBody(sendLoginOtpSchema, req.body);
    const result = await authService.sendLoginOtp(phone);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/login/google */
export async function loginWithGoogle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idToken } = validateBody(googleLoginSchema, req.body);
    const result = await authService.loginWithGoogle(idToken);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/refresh */
export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken } = validateBody(refreshSchema, req.body);
    const result = await authService.refreshSession(refreshToken);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/logout */
export async function logout(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const result = await authService.logoutUser(userId);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/forgot-password */
export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = validateBody(forgotPasswordSchema, req.body);
    const result = await authService.forgotPassword(email);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/reset-password */
export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { accessToken, newPassword } = validateBody(resetPasswordSchema, req.body);
    const result = await authService.resetPassword(accessToken, newPassword);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/auth/me */
export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.userId!;
    const result = await authService.getCurrentUser(userId);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}
