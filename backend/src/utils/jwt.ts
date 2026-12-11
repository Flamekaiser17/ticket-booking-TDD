import { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/AppError';

export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

function getAccessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET ?? process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }
  return secret;
}

function getRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET is not configured');
  }
  return secret;
}

/**
 * Signs a short-lived JWT access token containing userId and role.
 */
export function signAccessToken(payload: AuthTokenPayload): string {
  const expiresIn = (process.env.JWT_ACCESS_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getAccessSecret(), { expiresIn });
}

/**
 * Signs a long-lived JWT refresh token containing userId and role.
 */
export function signRefreshToken(payload: AuthTokenPayload): string {
  const expiresIn = (process.env.JWT_REFRESH_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getRefreshSecret(), { expiresIn });
}

/**
 * Verifies an access JWT and returns its typed AuthTokenPayload.
 */
export function verifyAccessToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, getAccessSecret()) as jwt.JwtPayload;
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.userId !== 'string' ||
      (decoded.role !== Role.USER && decoded.role !== Role.ADMIN)
    ) {
      throw new UnauthorizedError('Invalid authentication token');
    }

    return {
      userId: decoded.userId,
      role: decoded.role,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}
