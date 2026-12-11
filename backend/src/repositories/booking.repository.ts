import { BookingStatus, type Booking, type Event, type Prisma } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError';
import { prisma, runInTransaction } from '../lib/prisma';

export type BookingWithEvent = Prisma.BookingGetPayload<{ include: { event: true } }>;

export interface IBookingRepository {
  bookTicketsAtomically(userId: string, eventId: string, tickets: number): Promise<Booking>;
  addSeatsToEvent(eventId: string, seats: number): Promise<Event>;
  findUserBookings(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingAtomically(userId: string, bookingId: string): Promise<Booking>;
}

function assertEventNotStarted(eventDateTime: Date, now: Date, message: string): void {
  if (eventDateTime.getTime() <= now.getTime()) {
    throw new BadRequestError(message);
  }
}

function calculateTotalPrice(ticketPrice: number, tickets: number): number {
  return Number((ticketPrice * tickets).toFixed(2));
}

/**
 * Prisma-backed repository handling ACID booking, seat replenishment, and cancellation transactions.
 */
export class PrismaBookingRepository implements IBookingRepository {
  async bookTicketsAtomically(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return runInTransaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const now = new Date();
      assertEventNotStarted(
        event.dateTime,
        now,
        'Cannot book tickets for a past or already started event',
      );

      const decremented = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
          dateTime: { gt: now },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (decremented.count === 0) {
        throw new ConflictError('Insufficient seats available for this event');
      }

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: calculateTotalPrice(event.ticketPrice, tickets),
          status: BookingStatus.CONFIRMED,
        },
      });
    });
  }

  async addSeatsToEvent(eventId: string, seats: number): Promise<Event> {
    return runInTransaction(async (tx) => {
      const existing = await tx.event.findUnique({ where: { id: eventId } });
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      return tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: seats },
        },
      });
    });
  }

  async findUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBookingAtomically(userId: string, bookingId: string): Promise<Booking> {
    return runInTransaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You are not allowed to cancel another user booking');
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new ConflictError('Booking is already cancelled');
      }

      assertEventNotStarted(
        booking.event.dateTime,
        new Date(),
        'Cannot cancel a booking after the event has started',
      );

      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
        },
      });

      if (updated.count === 0) {
        throw new ConflictError('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    });
  }
}
