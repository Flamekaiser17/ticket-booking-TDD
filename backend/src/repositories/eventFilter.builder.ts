import type { Prisma } from '@prisma/client';
import type { EventSearchFilters } from '../repositories/event.repository';

function buildDateTimeFilter(
  now: Date,
  startDate?: Date,
  endDate?: Date,
): Prisma.DateTimeFilter {
  return {
    gt: now,
    ...(startDate ? { gte: startDate } : {}),
    ...(endDate ? { lte: endDate } : {}),
  };
}

function buildPriceFilter(
  minPrice?: number,
  maxPrice?: number,
): Prisma.FloatFilter | undefined {
  if (minPrice === undefined && maxPrice === undefined) {
    return undefined;
  }

  return {
    ...(minPrice !== undefined ? { gte: minPrice } : {}),
    ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
  };
}

/**
 * Builds a Prisma where clause for searching upcoming events with optional text, date, and price filters.
 */
export function buildUpcomingEventSearchWhere(
  filters: EventSearchFilters,
  now: Date,
): Prisma.EventWhereInput {
  const ticketPrice = buildPriceFilter(filters.minPrice, filters.maxPrice);

  return {
    dateTime: buildDateTimeFilter(now, filters.startDate, filters.endDate),
    ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' } } : {}),
    ...(filters.venue ? { venue: { contains: filters.venue, mode: 'insensitive' } } : {}),
    ...(filters.category
      ? { category: { equals: filters.category, mode: 'insensitive' } }
      : {}),
    ...(ticketPrice ? { ticketPrice } : {}),
  };
}
