import type {
  ApiErrorResponse,
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  LoginPayload,
  RegisterPayload,
  UpdateEventPayload,
} from '../types/api';

export const TOKEN_STORAGE_KEY = 'stagepass_token';
export const USER_STORAGE_KEY = 'stagepass_user';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');

/**
 * Typed HTTP error carrying backend status code and validation details.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: string[];

  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type') && init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please verify the backend is running.', 0);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errBody = (data ?? {}) as ApiErrorResponse;
    const message =
      errBody.details && errBody.details.length > 0
        ? errBody.details.join(' • ')
        : errBody.error || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, errBody.details);
  }

  return data as T;
}

function buildSearchQueryString(params: EventSearchParams): string {
  const query = new URLSearchParams();

  if (params.name?.trim()) query.set('name', params.name.trim());
  if (params.venue?.trim()) query.set('venue', params.venue.trim());
  if (params.category?.trim() && params.category !== 'All') {
    query.set('category', params.category.trim());
  }
  if (params.startDate?.trim()) {
    query.set('startDate', new Date(`${params.startDate}T00:00:00`).toISOString());
  }
  if (params.endDate?.trim()) {
    query.set('endDate', new Date(`${params.endDate}T23:59:59.999`).toISOString());
  }
  if (params.minPrice !== undefined && params.minPrice.trim() !== '') {
    query.set('minPrice', params.minPrice.trim());
  }
  if (params.maxPrice !== undefined && params.maxPrice.trim() !== '') {
    query.set('maxPrice', params.maxPrice.trim());
  }

  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const apiClient = {
  auth: {
    register(payload: RegisterPayload): Promise<AuthResponse> {
      return requestJson<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    login(payload: LoginPayload): Promise<AuthResponse> {
      return requestJson<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  events: {
    listUpcoming(): Promise<EventItem[]> {
      return requestJson<EventItem[]>('/events');
    },

    search(params: EventSearchParams): Promise<EventItem[]> {
      const qs = buildSearchQueryString(params);
      return requestJson<EventItem[]>(`/events/search${qs}`);
    },

    create(payload: CreateEventPayload): Promise<EventItem> {
      return requestJson<EventItem>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    update(eventId: string, payload: UpdateEventPayload): Promise<EventItem> {
      return requestJson<EventItem>(`/events/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    delete(eventId: string): Promise<{ message: string }> {
      return requestJson<{ message: string }>(`/events/${eventId}`, {
        method: 'DELETE',
      });
    },

    addSeats(eventId: string, seats: number): Promise<EventItem> {
      return requestJson<EventItem>(`/events/${eventId}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
    },
  },

  bookings: {
    book(eventId: string, tickets: number): Promise<BookingItem> {
      return requestJson<BookingItem>(`/events/${eventId}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      });
    },

    myBookings(): Promise<BookingItem[]> {
      return requestJson<BookingItem[]>('/bookings/me');
    },

    cancel(bookingId: string): Promise<BookingItem> {
      return requestJson<BookingItem>(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });
    },
  },
};
