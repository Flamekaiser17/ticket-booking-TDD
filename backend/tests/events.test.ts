import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { PrismaClient, Role } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const prisma = new PrismaClient();
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const testEventPrefix = `EVT-TEST-${runId}-`;
const createdEmails: string[] = [];

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events CRUD & Search Integration (Cloud PostgreSQL)', () => {
  const app = createApp();
  let adminToken = '';
  let userToken = '';

  beforeAll(async () => {
    const adminEmail = `events-admin-${runId}@evtbs-test.example.com`;
    const userEmail = `events-user-${runId}@evtbs-test.example.com`;
    createdEmails.push(adminEmail, userEmail);

    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.createMany({
      data: [
        { name: 'Events Admin', email: adminEmail, passwordHash, role: Role.ADMIN },
        { name: 'Events User', email: userEmail, passwordHash, role: Role.USER },
      ],
    });

    const [adminLogin, userLogin] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: adminEmail, password }),
      request(app).post('/api/auth/login').send({ email: userEmail, password }),
    ]);

    adminToken = adminLogin.body.token;
    userToken = userLogin.body.token;
  }, 20000);

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: testEventPrefix } },
    });
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  }, 20000);

  describe('POST /api/events', () => {
    it('creates an event as ADMIN and returns 201', async () => {
      const payload = {
        eventCode: `${testEventPrefix}CREATE-01`,
        name: 'Rock Symphony Live',
        venue: 'Grand Arena',
        category: 'Music',
        dateTime: futureIso(10),
        ticketPrice: 1200,
        seatsAvailable: 150,
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: payload.eventCode,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        ticketPrice: payload.ticketPrice,
        seatsAvailable: payload.seatsAvailable,
      });
      expect(res.body).toHaveProperty('id');
    }, 15000);

    it('rejects unauthenticated requests with 401 and non-admin USER with 403', async () => {
      const payload = {
        eventCode: `${testEventPrefix}AUTH-01`,
        name: 'Unauthorized Event',
        venue: 'City Hall',
        category: 'Tech',
        dateTime: futureIso(5),
        ticketPrice: 500,
        seatsAvailable: 50,
      };

      const unauth = await request(app).post('/api/events').send(payload);
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(nonAdmin.status).toBe(403);
    }, 15000);

    it('rejects negative price, negative seats, past date, or invalid fields with 400', async () => {
      const base = {
        eventCode: `${testEventPrefix}BAD-01`,
        name: 'Bad Event',
        venue: 'Hall A',
        category: 'Tech',
        dateTime: futureIso(5),
        ticketPrice: 100,
        seatsAvailable: 10,
      };

      const negativePrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, ticketPrice: -50 });
      expect(negativePrice.status).toBe(400);

      const negativeSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, seatsAvailable: -5 });
      expect(negativeSeats.status).toBe(400);

      const pastDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, dateTime: pastIso(2) });
      expect(pastDate.status).toBe(400);

      const missingName = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, name: '' });
      expect(missingName.status).toBe(400);
    }, 15000);

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const eventCode = `${testEventPrefix}DUP-01`;
      const payload = {
        eventCode,
        name: 'Original Event',
        venue: 'Main Stadium',
        category: 'Sports',
        dateTime: futureIso(12),
        ticketPrice: 800,
        seatsAvailable: 100,
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Duplicate Event' });
      expect(duplicate.status).toBe(409);
    }, 15000);
  });

  describe('GET /api/events', () => {
    it('returns upcoming events and excludes past events for authenticated users', async () => {
      const upcomingCode = `${testEventPrefix}UPCOMING-01`;
      const pastCode = `${testEventPrefix}PAST-01`;

      await prisma.event.createMany({
        data: [
          {
            eventCode: upcomingCode,
            name: 'Future Tech Summit',
            venue: 'Convention Center',
            category: 'Tech',
            dateTime: new Date(futureIso(20)),
            ticketPrice: 999,
            seatsAvailable: 200,
          },
          {
            eventCode: pastCode,
            name: 'Past Tech Summit',
            venue: 'Convention Center',
            category: 'Tech',
            dateTime: new Date(pastIso(3)),
            ticketPrice: 999,
            seatsAvailable: 200,
          },
        ],
      });

      const unauth = await request(app).get('/api/events');
      expect(unauth.status).toBe(401);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);

      const codes = (res.body as Array<{ eventCode: string }>).map((e) => e.eventCode);
      expect(codes).toContain(upcomingCode);
      expect(codes).not.toContain(pastCode);
    }, 15000);
  });

  describe('GET /api/events/search', () => {
    const codeA = `${testEventPrefix}SEARCH-A`;
    const codeB = `${testEventPrefix}SEARCH-B`;
    const codePast = `${testEventPrefix}SEARCH-PAST`;

    beforeAll(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: codeA,
            name: `Jazz Night ${runId}`,
            venue: 'Blue Note Club',
            category: 'Music',
            dateTime: new Date(futureIso(7)),
            ticketPrice: 450,
            seatsAvailable: 80,
          },
          {
            eventCode: codeB,
            name: `Cloud Native Conf ${runId}`,
            venue: 'Tech Park Auditorium',
            category: 'Tech',
            dateTime: new Date(futureIso(25)),
            ticketPrice: 1500,
            seatsAvailable: 300,
          },
          {
            eventCode: codePast,
            name: `Jazz Past ${runId}`,
            venue: 'Blue Note Club',
            category: 'Music',
            dateTime: new Date(pastIso(2)),
            ticketPrice: 450,
            seatsAvailable: 80,
          },
        ],
      });
    }, 15000);

    it('filters upcoming events by partial case-insensitive name and excludes past matches', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ name: `jazz` })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const codes = (res.body as Array<{ eventCode: string }>).map((e) => e.eventCode);
      expect(codes).toContain(codeA);
      expect(codes).not.toContain(codeB);
      expect(codes).not.toContain(codePast);
    }, 15000);

    it('filters by venue, category, date range, and price range', async () => {
      const byVenueAndCategory = await request(app)
        .get('/api/events/search')
        .query({ venue: 'tech park', category: 'Tech' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byVenueAndCategory.status).toBe(200);
      const venueCodes = (byVenueAndCategory.body as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(venueCodes).toContain(codeB);
      expect(venueCodes).not.toContain(codeA);

      const byDateAndPrice = await request(app)
        .get('/api/events/search')
        .query({
          startDate: futureIso(5),
          endDate: futureIso(10),
          minPrice: '400',
          maxPrice: '600',
        })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byDateAndPrice.status).toBe(200);
      const rangeCodes = (byDateAndPrice.body as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(rangeCodes).toContain(codeA);
      expect(rangeCodes).not.toContain(codeB);
    }, 15000);
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details as ADMIN and enforces RBAC, 404, and 409 eventCode uniqueness', async () => {
      const firstCode = `${testEventPrefix}UPD-01`;
      const secondCode = `${testEventPrefix}UPD-02`;

      const [first, second] = await Promise.all([
        prisma.event.create({
          data: {
            eventCode: firstCode,
            name: 'Initial Name',
            venue: 'Venue 1',
            category: 'Comedy',
            dateTime: new Date(futureIso(15)),
            ticketPrice: 300,
            seatsAvailable: 60,
          },
        }),
        prisma.event.create({
          data: {
            eventCode: secondCode,
            name: 'Other Event',
            venue: 'Venue 2',
            category: 'Comedy',
            dateTime: new Date(futureIso(16)),
            ticketPrice: 350,
            seatsAvailable: 70,
          },
        }),
      ]);

      const nonAdmin = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });
      expect(nonAdmin.status).toBe(403);

      const conflict = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: second.eventCode });
      expect(conflict.status).toBe(409);

      const notFound = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Missing Event' });
      expect(notFound.status).toBe(404);

      const updated = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: firstCode,
          name: 'Updated Comedy Night',
          ticketPrice: 450,
          seatsAvailable: 90,
        });

      expect(updated.status).toBe(200);
      expect(updated.body).toMatchObject({
        id: first.id,
        eventCode: firstCode,
        name: 'Updated Comedy Night',
        ticketPrice: 450,
        seatsAvailable: 90,
      });
    }, 15000);
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event as ADMIN and handles 403 and 404', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}DEL-01`,
          name: 'Disposable Event',
          venue: 'Pop-up Stage',
          category: 'Theater',
          dateTime: new Date(futureIso(8)),
          ticketPrice: 250,
          seatsAvailable: 40,
        },
      });

      const nonAdmin = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(nonAdmin.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);

      const afterDelete = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(afterDelete.status).toBe(404);
    }, 15000);
  });
});
