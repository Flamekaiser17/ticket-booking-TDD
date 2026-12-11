import { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/AppError';

export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

type TokenKind = 'access' | 'refresh';

const TOKEN_CONFIG: Record<
  TokenKind,
  { secretEnv: string; expiresEnv: string; defaultExpiresIn: string }
> = {
  access: {
    secretEnv: 'JWT_ACCESS_SECRET',
    expiresEnv: 'JWT_ACCESS_EXPIRES_IN',
    defaultExpiresIn: '15m',
  },
  refresh: {
    secretEnv: 'JWT_REFRESH_SECRET',
    expiresEnv: 'JWT_REFRESH_EXPIRES_IN',
    defaultExpiresIn: '7d',
  },
};

function getTokenSecret(kind: TokenKind): string {
  const { secretEnv } = TOKEN_CONFIG[kind];
  const secret = process.env[secretEnv] ?? process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(`${secretEnv} is not configured`);
  }
  return secret;
}

function signToken(kind: TokenKind, payload: AuthTokenPayload): string {
  const { expiresEnv, defaultExpiresIn } = TOKEN_CONFIG[kind];
  const expiresIn = (process.env[expiresEnv] ?? defaultExpiresIn) as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getTokenSecret(kind), { expiresIn });
}

/**
 * Signs a short-lived JWT access token containing userId and role.
 */
export function signAccessToken(payload: AuthTokenPayload): string {
  return signToken('access', payload);
}

/**
 * Signs a long-lived JWT refresh token containing userId and role.
 */
export function signRefreshToken(payload: AuthTokenPayload): string {
  return signToken('refresh', payload);
}

/**
 * Verifies an access JWT and returns its typed AuthTokenPayload.
 */
export function verifyAccessToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, getTokenSecret('access')) as jwt.JwtPayload;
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
