import type { Booking, Event } from '@prisma/client';
import type {
  BookingWithEvent,
  IBookingRepository,
} from '../repositories/booking.repository';

/**
 * Business logic for booking tickets, adding seats, and cancelling bookings.
 */
export class BookingService {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.bookingRepository.bookTicketsAtomically(userId, eventId, tickets);
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    return this.bookingRepository.addSeatsToEvent(eventId, seats);
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findUserBookings(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    return this.bookingRepository.cancelBookingAtomically(userId, bookingId);
  }
}
