import { z } from 'zod';

/**
 * Required trimmed non-empty string schema.
 */
export const nonEmptyText = (field: string) =>
  z.string().trim().min(1, `${field} is required`);

/**
 * Positive whole-number integer schema (>= 1).
 */
export const positiveWholeNumber = (field: string) =>
  z
    .number({ message: `${field} must be a whole number` })
    .int(`${field} must be a whole number`)
    .min(1, `${field} must be at least 1`);
