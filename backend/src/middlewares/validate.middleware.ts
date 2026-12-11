import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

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
