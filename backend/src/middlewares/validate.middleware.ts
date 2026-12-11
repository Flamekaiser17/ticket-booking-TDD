import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

declare global {
  namespace Express {
    interface Request {
      validatedQuery?: unknown;
    }
  }
}

/**
 * Express middleware that validates req.body against a Zod schema before reaching the controller.
 */
export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Express middleware that validates req.query against a Zod schema and attaches req.validatedQuery.
 * (Express 5 exposes req.query as a read-only getter, so parsed output is stored separately.)
 */
export function validateQuery<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.validatedQuery = schema.parse(req.query);
      next();
    } catch (err) {
      next(err);
    }
  };
}
