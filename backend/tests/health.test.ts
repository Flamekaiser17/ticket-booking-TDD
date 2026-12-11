import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BookingStatus, Role } from '@prisma/client';
import { createApp } from '../src/app';

describe('Backend foundation', () => {
  const app = createApp();

  it('GET /health returns 200 ok', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns 404 JSON error for unknown routes', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  it('exposes expected Prisma Role and BookingStatus enums', () => {
    expect(Role).toEqual({
      USER: 'USER',
      ADMIN: 'ADMIN',
    });
    expect(BookingStatus).toEqual({
      CONFIRMED: 'CONFIRMED',
      CANCELLED: 'CANCELLED',
    });
  });
});
