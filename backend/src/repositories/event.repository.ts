import type { Event } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { buildUpcomingEventSearchWhere } from './eventFilter.builder';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventData = Partial<CreateEventData>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface IEventRepository {
  create(data: CreateEventData): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  searchUpcoming(filters: EventSearchFilters, now: Date): Promise<Event[]>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  delete(id: string): Promise<void>;
}

/**
 * Prisma-backed repository for Event persistence and search queries.
 */
export class PrismaEventRepository implements IEventRepository {
  async create(data: CreateEventData): Promise<Event> {
    return prisma.event.create({ data });
  }

  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async searchUpcoming(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: buildUpcomingEventSearchWhere(filters, now),
      orderBy: { dateTime: 'asc' },
    });
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }
}
