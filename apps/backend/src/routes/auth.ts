import { Router } from 'express';
import { authLimiter } from '../middleware/rateLimiter';
import * as authController from '../controllers/auth.controller';

export const authRouter = Router();

// Apply stricter rate limiting to auth routes
authRouter.use(authLimiter);

authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
authRouter.post('/login/otp', authController.loginWithOtp);
authRouter.post('/login/google', authController.loginWithGoogle);
authRouter.post('/logout', authController.logout);
authRouter.post('/refresh', authController.refreshToken);
