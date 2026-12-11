import { z } from 'zod';
import { positiveWholeNumber } from './common.validator';

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumber('tickets'),
});

export const addSeatsSchema = z.object({
  seats: positiveWholeNumber('seats'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
