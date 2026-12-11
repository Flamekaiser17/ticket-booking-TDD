import { Role, type User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import type { IUserRepository } from '../repositories/user.repository';
import { signAccessToken, signRefreshToken } from '../utils/jwt';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
  refreshToken: string;
}

const SALT_ROUNDS = 10;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Strips sensitive fields such as passwordHash before exposing a User record.
 */
function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Builds an AuthResult containing sanitized user data and access/refresh JWTs.
 */
function buildAuthResult(user: User): AuthResult {
  const payload = { userId: user.id, role: user.role };
  return {
    user: toPublicUser(user),
    token: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

/**
 * Business logic for user registration and authentication.
 */
export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const createdUser = await this.userRepository.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: Role.USER,
    });

    return buildAuthResult(createdUser);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return buildAuthResult(user);
  }
}
