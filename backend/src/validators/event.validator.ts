import { z } from 'zod';

const futureDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'dateTime must be a valid ISO date string',
  })
  .transform((val) => new Date(val))
  .refine((date) => date.getTime() > Date.now(), {
    message: 'dateTime must be in the future',
  });

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'eventCode is required'),
  name: z.string().trim().min(1, 'name is required'),
  venue: z.string().trim().min(1, 'venue is required'),
  category: z.string().trim().min(1, 'category is required'),
  dateTime: futureDateSchema,
  ticketPrice: z.number().finite().nonnegative('ticketPrice must be non-negative'),
  seatsAvailable: z.number().int('seatsAvailable must be an integer').nonnegative('seatsAvailable must be non-negative'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1, 'eventCode cannot be empty').optional(),
    name: z.string().trim().min(1, 'name cannot be empty').optional(),
    venue: z.string().trim().min(1, 'venue cannot be empty').optional(),
    category: z.string().trim().min(1, 'category cannot be empty').optional(),
    dateTime: futureDateSchema.optional(),
    ticketPrice: z.number().finite().nonnegative('ticketPrice must be non-negative').optional(),
    seatsAvailable: z
      .number()
      .int('seatsAvailable must be an integer')
      .nonnegative('seatsAvailable must be non-negative')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const optionalDateQuery = z
  .string()
  .trim()
  .min(1)
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date query parameter',
  })
  .transform((val) => new Date(val))
  .optional();

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: optionalDateQuery,
    endDate: optionalDateQuery,
    minPrice: z.coerce.number().finite().nonnegative().optional(),
    maxPrice: z.coerce.number().finite().nonnegative().optional(),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot exceed maxPrice' },
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      q.startDate.getTime() <= q.endDate.getTime(),
    { message: 'startDate cannot be after endDate' },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
