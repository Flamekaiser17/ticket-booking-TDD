import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { EventsDashboard } from '../events/EventsDashboard';
import { MyBookingsView } from './MyBookingsView';

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

describe('Ticket Booking Flow & My Bookings Cancellation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(TOKEN_STORAGE_KEY, 'test-jwt-token');
    window.localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        id: 'u-1',
        name: 'Aarav',
        email: 'aarav@example.com',
        role: 'USER',
      }),
    );
    vi.restoreAllMocks();
  });

  it('opens BookingModal, computes live total, books tickets, and syncs seatsAvailable in dashboard', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'evt-1',
              eventCode: 'EVT-SYNC-01',
              name: 'Symphony Under Stars',
              venue: 'NCPA Open Air',
              category: 'Concert',
              dateTime: futureIso(5),
              ticketPrice: 1200,
              seatsAvailable: 10,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'bk-1',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 3,
            totalPrice: 3600,
            bookedAt: new Date().toISOString(),
            status: 'CONFIRMED',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <EventsDashboard />
      </AuthProvider>,
    );

    expect(await screen.findByText('Symphony Under Stars')).toBeInTheDocument();
    expect(screen.getByText('10 left')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Book Tickets' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('booking-live-total')).toHaveTextContent('₹1,200');

    const plusBtn = screen.getByRole('button', { name: 'Increase tickets' });
    fireEvent.click(plusBtn);
    fireEvent.click(plusBtn);

    expect(screen.getByTestId('booking-live-total')).toHaveTextContent('₹3,600');

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Booking' }));

    await waitFor(() => {
      expect(screen.getByText('Booking Confirmed')).toBeInTheDocument();
    });
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();

    const bookCallBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(bookCallBody).toEqual({ tickets: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('7 left')).toBeInTheDocument();
  });

  it('keeps BookingModal open and displays backend error on failed booking', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'evt-2',
              eventCode: 'EVT-ERR-02',
              name: 'Indie Theatre',
              venue: 'Prithvi',
              category: 'Theatre',
              dateTime: futureIso(4),
              ticketPrice: 500,
              seatsAvailable: 4,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'Insufficient seats available for this event' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <EventsDashboard />
      </AuthProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Book Tickets' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Booking' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Insufficient seats available for this event',
      );
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('renders My Bookings stubs and cancels an upcoming CONFIRMED booking', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'bk-upcoming',
              userId: 'u-1',
              eventId: 'evt-1',
              tickets: 2,
              totalPrice: 2400,
              bookedAt: pastIso(1),
              status: 'CONFIRMED',
              event: {
                id: 'evt-1',
                eventCode: 'EVT-UP-01',
                name: 'Upcoming Jazz Fest',
                venue: 'Blue Note',
                category: 'Concert',
                dateTime: futureIso(6),
                ticketPrice: 1200,
                seatsAvailable: 8,
              },
            },
            {
              id: 'bk-cancelled',
              userId: 'u-1',
              eventId: 'evt-2',
              tickets: 1,
              totalPrice: 500,
              bookedAt: pastIso(2),
              status: 'CANCELLED',
              event: {
                id: 'evt-2',
                eventCode: 'EVT-OLD-02',
                name: 'Cancelled Comedy',
                venue: 'Canvas Club',
                category: 'Comedy',
                dateTime: futureIso(10),
                ticketPrice: 500,
                seatsAvailable: 20,
              },
            },
            {
              id: 'bk-started',
              userId: 'u-1',
              eventId: 'evt-3',
              tickets: 1,
              totalPrice: 900,
              bookedAt: pastIso(5),
              status: 'CONFIRMED',
              event: {
                id: 'evt-3',
                eventCode: 'EVT-PAST-03',
                name: 'Past Keynote',
                venue: 'Convention Hall',
                category: 'Conference',
                dateTime: pastIso(1),
                ticketPrice: 900,
                seatsAvailable: 12,
              },
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'bk-upcoming',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: 2400,
            bookedAt: pastIso(1),
            status: 'CANCELLED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <MyBookingsView />
      </AuthProvider>,
    );

    expect(await screen.findByText('Upcoming Jazz Fest')).toBeInTheDocument();
    expect(screen.getByText('EVT-UP-01')).toBeInTheDocument();
    expect(screen.getByText('₹2,400')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Comedy')).toBeInTheDocument();
    expect(screen.getByText('Past Keynote')).toBeInTheDocument();

    // Only the upcoming CONFIRMED booking should expose an active Cancel button
    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(cancelButtons[0]!);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Booking for "Upcoming Jazz Fest" cancelled. 2 seats returned.',
      );
    });

    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/bookings/bk-upcoming/cancel');
    expect(screen.queryAllByRole('button', { name: 'Cancel' })).toHaveLength(0);
  });

  it('displays backend error message if booking cancellation fails', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'bk-err',
              userId: 'u-1',
              eventId: 'evt-1',
              tickets: 1,
              totalPrice: 1000,
              bookedAt: pastIso(1),
              status: 'CONFIRMED',
              event: {
                id: 'evt-1',
                eventCode: 'EVT-FAIL-01',
                name: 'Almost Starting Event',
                venue: 'Arena',
                category: 'Sports',
                dateTime: futureIso(1),
                ticketPrice: 1000,
                seatsAvailable: 5,
              },
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'Cannot cancel a booking after the event has started' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <MyBookingsView />
      </AuthProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Cannot cancel a booking after the event has started',
      );
    });
  });
});
