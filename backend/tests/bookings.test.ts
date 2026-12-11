import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { BookingStatus, PrismaClient, Role } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const prisma = new PrismaClient();
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const testEventPrefix = `BOOK-TEST-${runId}-`;
const createdEmails: string[] = [];

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(daysAgo: number): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

describe('Bookings, Add Seats & Cancellation Integration (Cloud PostgreSQL)', () => {
  const app = createApp();
  let adminToken = '';
  let userToken = '';
  let otherUserToken = '';
  let userId = '';
  let otherUserId = '';

  beforeAll(async () => {
    const adminEmail = `book-admin-${runId}@evtbs-test.example.com`;
    const userEmail = `book-user-${runId}@evtbs-test.example.com`;
    const otherEmail = `book-other-${runId}@evtbs-test.example.com`;
    createdEmails.push(adminEmail, userEmail, otherEmail);

    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);

    const [admin, user, other] = await Promise.all([
      prisma.user.create({
        data: { name: 'Booking Admin', email: adminEmail, passwordHash, role: Role.ADMIN },
      }),
      prisma.user.create({
        data: { name: 'Booking User', email: userEmail, passwordHash, role: Role.USER },
      }),
      prisma.user.create({
        data: { name: 'Other User', email: otherEmail, passwordHash, role: Role.USER },
      }),
    ]);

    userId = user.id;
    otherUserId = other.id;

    const [adminLogin, userLogin, otherLogin] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: admin.email, password }),
      request(app).post('/api/auth/login').send({ email: user.email, password }),
      request(app).post('/api/auth/login').send({ email: other.email, password }),
    ]);

    adminToken = adminLogin.body.token;
    userToken = userLogin.body.token;
    otherUserToken = otherLogin.body.token;
  }, 20000);

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: {
        OR: [
          { event: { eventCode: { startsWith: testEventPrefix } } },
          { user: { email: { in: createdEmails } } },
        ],
      },
    });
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

  describe('POST /api/events/:id/book', () => {
    it('books tickets atomically, snapshots totalPrice, decrements seatsAvailable, and creates CONFIRMED booking', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}BOOK-OK`,
          name: 'Symphony Concert',
          venue: 'Concert Hall',
          category: 'Music',
          dateTime: futureDate(10),
          ticketPrice: 250,
          seatsAvailable: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 750,
        status: BookingStatus.CONFIRMED,
      });
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('bookedAt');

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating event ticketPrice afterward must not alter booked snapshot totalPrice
      await prisma.event.update({
        where: { id: event.id },
        data: { ticketPrice: 999 },
      });
      const dbBooking = await prisma.booking.findUnique({ where: { id: res.body.id } });
      expect(dbBooking?.totalPrice).toBe(750);
    }, 15000);

    it('rejects unauthenticated requests with 401 and unknown event with 404', async () => {
      const unauth = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/book')
        .send({ tickets: 1 });
      expect(unauth.status).toBe(401);

      const notFound = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(notFound.status).toBe(404);
    }, 15000);

    it('rejects invalid ticket counts (<= 0, non-integer, missing) with 400 and leaves seats unchanged', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}BOOK-INVALID`,
          name: 'Validation Show',
          venue: 'Arena',
          category: 'Comedy',
          dateTime: futureDate(6),
          ticketPrice: 100,
          seatsAvailable: 5,
        },
      });

      for (const badBody of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, {}, { tickets: 'two' }]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(badBody);
        expect(res.status).toBe(400);
      }

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(5);
    }, 15000);

    it('rejects booking when requested tickets exceed seatsAvailable and leaves seats unchanged', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}BOOK-OVER`,
          name: 'Limited Show',
          venue: 'Club',
          category: 'Music',
          dateTime: futureDate(8),
          ticketPrice: 400,
          seatsAvailable: 2,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect([400, 409]).toContain(res.status);

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(2);
    }, 15000);

    it('rejects booking a past event with 400 and leaves seats unchanged', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}BOOK-PAST`,
          name: 'Old Concert',
          venue: 'Club',
          category: 'Music',
          dateTime: pastDate(1),
          ticketPrice: 400,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(20);
    }, 15000);

    it('prevents overselling under concurrent booking requests', async () => {
      const initialSeats = 5;
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}BOOK-RACE`,
          name: 'Hot Ticket Show',
          venue: 'Stadium',
          category: 'Sports',
          dateTime: futureDate(14),
          ticketPrice: 500,
          seatsAvailable: initialSeats,
        },
      });

      // Fire 5 simultaneous requests each trying to book 2 seats (10 requested vs 5 available -> at most 2 can succeed)
      const responses = await Promise.all(
        Array.from({ length: 5 }, (_, idx) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${idx % 2 === 0 ? userToken : otherUserToken}`)
            .send({ tickets: 2 }),
        ),
      );

      const succeeded = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 400 || r.status === 409);

      expect(succeeded.length).toBe(2);
      expect(rejected.length).toBe(3);

      const totalBookedTickets = succeeded.reduce(
        (sum, r) => sum + (r.body.tickets as number),
        0,
      );
      expect(totalBookedTickets).toBe(4);
      expect(totalBookedTickets).toBeLessThanOrEqual(initialSeats);

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(1);
      expect(refreshed!.seatsAvailable).toBeGreaterThanOrEqual(0);
    }, 25000);
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats as ADMIN and enforces auth, RBAC, validation, and 404', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}ADD-SEATS`,
          name: 'Expandable Venue Event',
          venue: 'Expo Center',
          category: 'Tech',
          dateTime: futureDate(12),
          ticketPrice: 300,
          seatsAvailable: 10,
        },
      });

      const unauth = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 5 });
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 5 });
      expect(nonAdmin.status).toBe(403);

      const badSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const floatSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 2.5 });
      expect(floatSeats.status).toBe(400);

      const missingEvent = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 5 });
      expect(missingEvent.status).toBe(404);

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 15 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(25);
    }, 15000);
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details and requires auth', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}MY-BOOKINGS`,
          name: 'My Bookings Event',
          venue: 'City Theater',
          category: 'Theater',
          dateTime: futureDate(9),
          ticketPrice: 180,
          seatsAvailable: 20,
        },
      });

      const userBook = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(userBook.status).toBe(201);

      const otherBook = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });
      expect(otherBook.status).toBe(201);

      const unauth = await request(app).get('/api/bookings/me');
      expect(unauth.status).toBe(401);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);

      const bookings = res.body as Array<{
        id: string;
        userId: string;
        event?: { id: string; eventCode: string; name: string };
      }>;
      expect(bookings.length).toBeGreaterThanOrEqual(1);
      expect(bookings.every((b) => b.userId === userId)).toBe(true);
      expect(bookings.some((b) => b.id === userBook.body.id)).toBe(true);
      expect(bookings.some((b) => b.id === otherBook.body.id)).toBe(false);
      expect(bookings.some((b) => b.userId === otherUserId)).toBe(false);

      const matched = bookings.find((b) => b.id === userBook.body.id);
      expect(matched?.event).toMatchObject({
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
      });
    }, 15000);
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a CONFIRMED booking and atomically restores seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}CANCEL-OK`,
          name: 'Cancellable Event',
          venue: 'Hall B',
          category: 'Music',
          dateTime: futureDate(11),
          ticketPrice: 200,
          seatsAvailable: 10,
        },
      });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      expect(booked.status).toBe(201);

      const cancelRes = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe(BookingStatus.CANCELLED);

      const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshedEvent?.seatsAvailable).toBe(10);
    }, 15000);

    it('rejects cancelling another user booking (403) and double cancellation (400/409) without corrupting seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}CANCEL-GUARD`,
          name: 'Guarded Event',
          venue: 'Hall C',
          category: 'Tech',
          dateTime: futureDate(15),
          ticketPrice: 300,
          seatsAvailable: 10,
        },
      });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      expect(booked.status).toBe(201);

      const otherCancel = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      const seatsAfterForbidden = await prisma.event.findUnique({ where: { id: event.id } });
      expect(seatsAfterForbidden?.seatsAvailable).toBe(7);

      const firstCancel = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect([400, 409]).toContain(secondCancel.status);

      const seatsAfterDoubleCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(seatsAfterDoubleCancel?.seatsAvailable).toBe(10);
    }, 15000);

    it('rejects cancelling after event has started (400) and returns 404 for unknown booking ID', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: `${testEventPrefix}CANCEL-PAST`,
          name: 'Started Event',
          venue: 'Hall D',
          category: 'Music',
          dateTime: pastDate(1),
          ticketPrice: 150,
          seatsAvailable: 5,
        },
      });

      const pastBooking = await prisma.booking.create({
        data: {
          userId,
          eventId: pastEvent.id,
          tickets: 2,
          totalPrice: 300,
          status: BookingStatus.CONFIRMED,
        },
      });

      const pastCancel = await request(app)
        .post(`/api/bookings/${pastBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(pastCancel.status).toBe(400);

      const refreshed = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(refreshed?.seatsAvailable).toBe(5);

      const notFound = await request(app)
        .post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(notFound.status).toBe(404);
    }, 15000);
  });
});
