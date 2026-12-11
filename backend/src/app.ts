import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { authRouter } from './routes/auth.routes';
import { healthRouter } from './routes/health.routes';

/**
 * Creates and configures the Express application without binding to a network port.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use(healthRouter);
  app.use('/api/auth', authRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
