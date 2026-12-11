import 'dotenv/config';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { PrismaClient, Role } from '@prisma/client';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { authenticate, requireAdmin } from '../src/middlewares/auth.middleware';
import { errorHandler } from '../src/middlewares/errorHandler';

const prisma = new PrismaClient();
const createdEmails: string[] = [];

function uniqueEmail(prefix: string): string {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@evtbs-test.example.com`;
  createdEmails.push(email);
  return email;
}

describe('Auth & RBAC Integration (Cloud PostgreSQL)', () => {
  const app = createApp();

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('creates a user in PostgreSQL, hashes password, and returns 201 + tokens + sanitized user', async () => {
      const email = uniqueEmail('register-ok');
      const payload = {
        name: 'Alice Tester',
        email,
        password: 'StrongPassword123!',
      };

      const response = await request(app).post('/api/auth/register').send(payload);

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.refreshToken).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: payload.name,
        email: payload.email,
        role: Role.USER,
      });
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).not.toHaveProperty('passwordHash');

      const dbUser = await prisma.user.findUnique({ where: { email } });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe(payload.password);
      expect(await bcrypt.compare(payload.password, dbUser!.passwordHash)).toBe(true);
    }, 15000);

    it('rejects duplicate email with 409 Conflict', async () => {
      const email = uniqueEmail('register-dup');
      const payload = {
        name: 'First User',
        email,
        password: 'Password123!',
      };

      const first = await request(app).post('/api/auth/register').send(payload);
      expect(first.status).toBe(201);

      const second = await request(app).post('/api/auth/register').send({
        name: 'Duplicate User',
        email,
        password: 'AnotherPassword123!',
      });

      expect(second.status).toBe(409);
      expect(second.body).toHaveProperty('error');
    }, 15000);

    it('rejects invalid input with 400 Bad Request', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    }, 15000);
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 and a JWT token containing { userId, role } for valid credentials', async () => {
      const email = uniqueEmail('login-ok');
      const password = 'ValidPassword123!';

      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email,
        password,
      });
      expect(registerRes.status).toBe(201);

      const loginRes = await request(app).post('/api/auth/login').send({
        email,
        password,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toEqual(expect.any(String));
      expect(loginRes.body.refreshToken).toEqual(expect.any(String));
      expect(loginRes.body.user).not.toHaveProperty('passwordHash');

      const accessSecret = process.env.JWT_ACCESS_SECRET ?? process.env.JWT_SECRET ?? '';
      const decoded = jwt.verify(loginRes.body.token, accessSecret) as jwt.JwtPayload;
      expect(decoded.userId).toBe(registerRes.body.user.id);
      expect(decoded.role).toBe(Role.USER);
    }, 15000);

    it('returns 401 for wrong password', async () => {
      const email = uniqueEmail('login-wrong-pw');
      await request(app).post('/api/auth/register').send({
        name: 'Wrong Pw User',
        email,
        password: 'CorrectPassword123!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email,
        password: 'WrongPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    }, 15000);

    it('returns 401 for unknown email', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'does-not-exist@evtbs-test.example.com',
        password: 'AnyPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    }, 15000);
  });

  describe('authenticate & requireAdmin middlewares', () => {
    const rbacApp = express();
    rbacApp.use(express.json());
    rbacApp.get('/protected', authenticate, (req, res) => {
      res.status(200).json({ user: req.user });
    });
    rbacApp.get('/admin', authenticate, requireAdmin, (req, res) => {
      res.status(200).json({ message: 'admin-access-granted', user: req.user });
    });
    rbacApp.use(errorHandler);

    it('returns 401 when Authorization header is missing or invalid', async () => {
      const noHeader = await request(rbacApp).get('/protected');
      expect(noHeader.status).toBe(401);

      const badFormat = await request(rbacApp)
        .get('/protected')
        .set('Authorization', 'Token abc');
      expect(badFormat.status).toBe(401);

      const invalidToken = await request(rbacApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalidToken.status).toBe(401);
    });

    it('rejects a refresh token used as an access Bearer token with 401', async () => {
      const refreshSecret = process.env.JWT_REFRESH_SECRET;
      if (!refreshSecret) {
        throw new Error('JWT_REFRESH_SECRET must be configured in .env');
      }
      const refreshToken = jwt.sign(
        { userId: 'user-123', role: Role.USER },
        refreshSecret,
        { expiresIn: '7d' },
      );

      const res = await request(rbacApp)
        .get('/protected')
        .set('Authorization', `Bearer ${refreshToken}`);

      expect(res.status).toBe(401);
    });

    it('returns 403 when a USER role accesses an ADMIN route', async () => {
      const email = uniqueEmail('rbac-user');
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email,
        password: 'Password123!',
      });
      expect(registerRes.status).toBe(201);

      const res = await request(rbacApp)
        .get('/admin')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(403);
      expect(res.body).toHaveProperty('error');
    }, 15000);

    it('allows an ADMIN role to access an ADMIN route', async () => {
      const email = uniqueEmail('rbac-admin');
      const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
      await prisma.user.create({
        data: {
          name: 'Admin User',
          email,
          passwordHash,
          role: Role.ADMIN,
        },
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email,
        password: 'AdminPassword123!',
      });
      expect(loginRes.status).toBe(200);

      const res = await request(rbacApp)
        .get('/admin')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('admin-access-granted');
      expect(res.body.user.role).toBe(Role.ADMIN);
    }, 15000);
  });
});
