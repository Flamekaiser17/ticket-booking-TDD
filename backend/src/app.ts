import cors from 'cors';
import express, { type Express } from 'express';
import { buildCorsOptions } from './config/cors';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { authRouter } from './routes/auth.routes';
import { bookingRouter, eventBookingRouter } from './routes/booking.routes';
import { eventRouter } from './routes/event.routes';
import { healthRouter } from './routes/health.routes';

/**
 * Creates and configures the Express application without binding to a network port.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors(buildCorsOptions()));
  app.use(express.json());

  app.use(healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventBookingRouter);
  app.use('/api/events', eventRouter);
  app.use('/api/bookings', bookingRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
