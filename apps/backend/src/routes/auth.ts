/**
 * Auth routes — maps HTTP endpoints to controller handlers.
 * Public routes: signup, login, OTP, forgot/reset password, refresh.
 * Protected routes: /me, /logout.
 */

import { Router } from 'express';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter';
import { authenticate } from '../middleware/auth';
import * as authController from '../controllers/auth.controller';

export const authRouter = Router();

// ── Public routes (rate-limited) ───────────────────────────────────

// Sign-up flows
authRouter.post('/signup-influencer', otpLimiter, authController.signupInfluencer);
authRouter.post('/signup-brand', authLimiter, authController.signupBrand);

// OTP verification
authRouter.post('/verify-otp', otpLimiter, authController.verifyOtp);

// Login flows
authRouter.post('/login', authLimiter, authController.login);
authRouter.post('/login/otp', otpLimiter, authController.sendLoginOtp);
authRouter.post('/login/google', authLimiter, authController.loginWithGoogle);

// Session management
authRouter.post('/refresh', authLimiter, authController.refresh);

// Password recovery
authRouter.post('/forgot-password', authLimiter, authController.forgotPassword);
authRouter.post('/reset-password', authLimiter, authController.resetPassword);

// ── Protected routes ───────────────────────────────────────────────

authRouter.get('/me', authenticate, authController.getMe);
authRouter.post('/logout', authenticate, authController.logout);
