import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { BookingService } from '../services/booking.service';
import { addSeatsSchema, bookTicketsSchema } from '../validators/booking.validator';

const bookingRepository = new PrismaBookingRepository();
const bookingService = new BookingService(bookingRepository);
const bookingController = new BookingController(bookingService);

export const eventBookingRouter = Router();
eventBookingRouter.post(
  '/:id/book',
  authenticate,
  validateBody(bookTicketsSchema),
  bookingController.book,
);
eventBookingRouter.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  validateBody(addSeatsSchema),
  bookingController.addSeats,
);

export const bookingRouter = Router();
bookingRouter.use(authenticate);
bookingRouter.get('/me', bookingController.getMyBookings);
bookingRouter.post('/:id/cancel', bookingController.cancel);
