import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateBody, validateQuery } from '../middlewares/validate.middleware';
import { PrismaEventRepository } from '../repositories/event.repository';
import { EventService } from '../services/event.service';
import {
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

const eventRepository = new PrismaEventRepository();
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

export const eventRouter = Router();

eventRouter.use(authenticate);

// Register /search before /:id so "search" is not matched as an event ID
eventRouter.get('/search', validateQuery(searchEventsQuerySchema), eventController.search);
eventRouter.get('/', eventController.listUpcoming);
eventRouter.post('/', requireAdmin, validateBody(createEventSchema), eventController.create);
eventRouter.put('/:id', requireAdmin, validateBody(updateEventSchema), eventController.update);
eventRouter.delete('/:id', requireAdmin, eventController.remove);
