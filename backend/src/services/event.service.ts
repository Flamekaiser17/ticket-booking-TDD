import type { Event } from '@prisma/client';
import { ConflictError, NotFoundError } from '../errors/AppError';
import type {
  CreateEventData,
  EventSearchFilters,
  IEventRepository,
  UpdateEventData,
} from '../repositories/event.repository';

/**
 * Business logic for managing and searching events.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(data: CreateEventData): Promise<Event> {
    const existing = await this.eventRepository.findByEventCode(data.eventCode);
    if (existing) {
      throw new ConflictError(`Event with code "${data.eventCode}" already exists`);
    }

    return this.eventRepository.create(data);
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async searchUpcomingEvents(filters: EventSearchFilters): Promise<Event[]> {
    return this.eventRepository.searchUpcoming(filters, new Date());
  }

  async updateEvent(id: string, data: UpdateEventData): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (data.eventCode && data.eventCode !== existing.eventCode) {
      const codeOwner = await this.eventRepository.findByEventCode(data.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event with code "${data.eventCode}" already exists`);
      }
    }

    return this.eventRepository.update(id, data);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    await this.eventRepository.delete(id);
  }
}
