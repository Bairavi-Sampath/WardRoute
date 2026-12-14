import { Router } from 'express';
import { z } from 'zod';
import { authenticate, loginRateLimiter } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { UserModel } from '../models/User.js';
import { UnauthorizedError } from '../utils/errors.js';
import {
  ACCESS_COOKIE_NAME,
  generateCsrfToken,
  getAuthCookieOptions,
  getXsrfCookieOptions,
  isActiveUserRole,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  XSRF_COOKIE_NAME,
  type UserRole,
} from '../utils/jwt.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setSessionCookies(
  res: Parameters<typeof authRouter.post>[1] extends never
    ? never
    : import('express').Response,
  payload: { sub: string; role: UserRole; tokenVersion: number },
) {
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const csrfToken = generateCsrfToken();

  res.cookie(
    ACCESS_COOKIE_NAME,
    accessToken,
    getAuthCookieOptions(ACCESS_MAX_AGE_MS),
  );
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getAuthCookieOptions(REFRESH_MAX_AGE_MS),
  );
  res.cookie(XSRF_COOKIE_NAME, csrfToken, getXsrfCookieOptions(REFRESH_MAX_AGE_MS));
}

authRouter.post(
  '/login',
  loginRateLimiter,
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const user = await UserModel.findOne({ email: email.toLowerCase() }).select(
        '+passwordHash',
      );

      if (!user || !user.isActive) {
        throw new UnauthorizedError('Invalid email or password.');
      }

      if (!isActiveUserRole(user.role)) {
        throw new UnauthorizedError(
          'Maintenance portal login has been retired. Maintenance work is managed by Admin.',
        );
      }

      const validPassword = await user.comparePassword(password);
      if (!validPassword) {
        throw new UnauthorizedError('Invalid email or password.');
      }

      setSessionCookies(res, {
        sub: String(user._id),
        role: user.role,
        tokenVersion: user.tokenVersion,
      });

      await AuditLogModel.create({
        action: 'AUTH_LOGIN',
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        targetId: String(user._id),
        summary: `User ${user.email} signed in`,
      });

      res.status(200).json({ user: user.toSafeJSON() });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token missing');
    }

    const payload = verifyRefreshToken(refreshToken);
    const user = await UserModel.findById(payload.sub);

    if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedError('Session revoked or user inactive');
    }

    if (!isActiveUserRole(user.role)) {
      throw new UnauthorizedError(
        'This account role is retired. Maintenance work is managed by Admin.',
      );
    }

    setSessionCookies(res, {
      sub: String(user._id),
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    res.status(200).json({ user: user.toSafeJSON() });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired refresh token'));
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const accessToken = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;
    if (accessToken) {
      try {
        const payload = verifyRefreshToken(
          (req.cookies?.[REFRESH_COOKIE_NAME] as string) || '',
        );
        const user = await UserModel.findById(payload.sub);
        if (user) {
          user.tokenVersion += 1;
          await user.save();
          await AuditLogModel.create({
            action: 'AUTH_LOGOUT',
            actorId: user._id,
            actorName: user.name,
            actorRole: user.role,
            targetId: String(user._id),
            summary: `User ${user.email} signed out`,
          });
        }
      } catch {
        // Proceed with clearing cookies even if token already expired
      }
    }

    res.clearCookie(ACCESS_COOKIE_NAME, { path: '/' });
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
    res.clearCookie(XSRF_COOKIE_NAME, { path: '/' });
    res.status(200).json({ message: 'Signed out successfully' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', authenticate, (req, res) => {
  res.status(200).json({ user: req.user!.toSafeJSON() });
});
