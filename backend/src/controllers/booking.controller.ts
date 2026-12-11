import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import type { BookingService } from '../services/booking.service';
import type { AddSeatsInput, BookTicketsInput } from '../validators/booking.validator';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.userId;
}

/**
 * HTTP controller for booking, seat replenishment, and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const eventId = String(req.params.id);
    const { tickets } = req.body as BookTicketsInput;

    const booking = await this.bookingService.bookTickets(userId, eventId, tickets);
    res.status(201).json(booking);
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const eventId = String(req.params.id);
    const { seats } = req.body as AddSeatsInput;

    const updatedEvent = await this.bookingService.addSeats(eventId, seats);
    res.status(200).json(updatedEvent);
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const bookings = await this.bookingService.getUserBookings(userId);
    res.status(200).json(bookings);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const bookingId = String(req.params.id);

    const cancelled = await this.bookingService.cancelBooking(userId, bookingId);
    res.status(200).json(cancelled);
  };
}
