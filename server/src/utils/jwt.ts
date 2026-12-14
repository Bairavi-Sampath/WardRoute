import crypto from 'node:crypto';
import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * The four access types supported by WardRoute.
 *
 * Historical `MAINTENANCE` accounts may still exist in MongoDB for audit
 * continuity, but they are legacy records only: they cannot log in, refresh a
 * session, or pass RBAC checks.
 */
export const ACTIVE_USER_ROLES = ['DOCTOR', 'STAFF', 'ADMIN'] as const;

export type UserRole = (typeof ACTIVE_USER_ROLES)[number];

export function isActiveUserRole(role: string): role is UserRole {
  return (ACTIVE_USER_ROLES as readonly string[]).includes(role);
}

export interface TokenPayload {
  sub: string;
  role: UserRole;
  tokenVersion: number;
}

export const ACCESS_COOKIE_NAME = 'wr_access_token';
export const REFRESH_COOKIE_NAME = 'wr_refresh_token';
export const XSRF_COOKIE_NAME = 'XSRF-TOKEN';

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function getAuthCookieOptions(maxAgeMs: number): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function getXsrfCookieOptions(maxAgeMs: number): CookieOptions {
  return {
    httpOnly: false, // Must be readable by Axios to send X-XSRF-TOKEN header
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}
