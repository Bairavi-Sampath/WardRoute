import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { UserModel, type IUser } from '../models/User.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import {
  ACCESS_COOKIE_NAME,
  isActiveUserRole,
  verifyAccessToken,
  XSRF_COOKIE_NAME,
  type UserRole,
} from '../utils/jwt.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new UnauthorizedError('Authentication cookie missing');
    }

    const payload = verifyAccessToken(token);
    const user = await UserModel.findById(payload.sub);

    if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedError('Session is invalid or revoked');
    }

    // Legacy MAINTENANCE records are preserved for audit/history but their
    // sessions are no longer valid access types.
    if (!isActiveUserRole(user.role)) {
      throw new UnauthorizedError(
        'This account role is retired. Maintenance work is managed by Admin.',
      );
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ForbiddenError(
          `Role ${req.user.role} is not authorized to perform this action`,
        ),
      );
      return;
    }
    next();
  };
}

/**
 * Double-submit cookie CSRF check for state-changing requests.
 */
export function verifyCsrf(req: Request, _res: Response, next: NextFunction) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  // Login & refresh establish/rotate the CSRF cookie
  if (
    req.path === '/api/v1/auth/login' ||
    req.path === '/api/v1/auth/refresh'
  ) {
    next();
    return;
  }

  // Only enforce CSRF when an authenticated session cookie is present
  if (!req.cookies?.[ACCESS_COOKIE_NAME]) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[XSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.get('x-xsrf-token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_INVALID'));
    return;
  }

  next();
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
  },
});
