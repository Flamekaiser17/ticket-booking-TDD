import type { NextFunction, Request, Response } from 'express';
import { AppError, NotFoundError } from '../errors/AppError';

/**
 * Forwards unmatched routes as a 404 NotFoundError.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

/**
 * Global Express error-handling middleware translating AppError instances to JSON responses.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}
