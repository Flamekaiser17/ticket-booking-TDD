import { z } from 'zod';

const positiveWholeNumber = (field: string) =>
  z
    .number({ message: `${field} must be a whole number` })
    .int(`${field} must be a whole number`)
    .min(1, `${field} must be at least 1`);

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumber('tickets'),
});

export const addSeatsSchema = z.object({
  seats: positiveWholeNumber('seats'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
