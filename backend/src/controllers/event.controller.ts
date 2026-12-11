import type { Request, Response } from 'express';
import type { EventService } from '../services/event.service';
import {
  searchEventsQuerySchema,
  type CreateEventInput,
  type UpdateEventInput,
} from '../validators/event.validator';

/**
 * HTTP controller for event CRUD and search operations.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.createEvent(req.body as CreateEventInput);
    res.status(201).json(event);
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcomingEvents();
    res.status(200).json(events);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = searchEventsQuerySchema.parse(req.query);
    const events = await this.eventService.searchUpcomingEvents(filters);
    res.status(200).json(events);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = String(req.params.id);
    const updated = await this.eventService.updateEvent(id, req.body as UpdateEventInput);
    res.status(200).json(updated);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const id = String(req.params.id);
    await this.eventService.deleteEvent(id);
    res.status(200).json({ message: 'Event deleted successfully' });
  };
}
