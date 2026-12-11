import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { Navbar } from '../layout/Navbar';
import { EventsDashboard } from './EventsDashboard';

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

describe('EventsDashboard & Navbar', () => {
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

  it('fetches GET /api/events on load and disables Sold Out and Event Started cards', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 'e-1',
            eventCode: 'EVT-LIVE-01',
            name: 'Indie Rock Live',
            venue: 'Hard Rock Stage',
            category: 'Concert',
            dateTime: futureIso(5),
            ticketPrice: 1200,
            seatsAvailable: 25,
          },
          {
            id: 'e-2',
            eventCode: 'EVT-FULL-02',
            name: 'Sold Out Gala',
            venue: 'Opera House',
            category: 'Theatre',
            dateTime: futureIso(7),
            ticketPrice: 2500,
            seatsAvailable: 0,
          },
          {
            id: 'e-3',
            eventCode: 'EVT-OLD-03',
            name: 'Started Summit',
            venue: 'Expo Center',
            category: 'Conference',
            dateTime: pastIso(1),
            ticketPrice: 800,
            seatsAvailable: 10,
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <AuthProvider>
        <EventsDashboard />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();
    });

    expect(screen.getByText('EVT-LIVE-01')).toBeInTheDocument();
    expect(screen.getByText('₹1,200')).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: 'Book Tickets' });
    const soldOutBtn = screen.getByRole('button', { name: 'Sold Out' });
    const startedBtn = screen.getByRole('button', { name: 'Event Started' });

    expect(bookBtn).toBeEnabled();
    expect(soldOutBtn).toBeDisabled();
    expect(startedBtn).toBeDisabled();
  });

  it('calls GET /api/events/search with filters and reloads GET /api/events on Reset Filters', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'e-9',
              eventCode: 'EVT-JAZZ-09',
              name: 'Jazz Night',
              venue: 'Blue Note',
              category: 'Concert',
              dateTime: futureIso(3),
              ticketPrice: 750,
              seatsAvailable: 40,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    render(
      <AuthProvider>
        <EventsDashboard />
      </AuthProvider>,
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByLabelText('Event Name'), { target: { value: 'Jazz' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Concert' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      '/events/search?name=Jazz&category=Concert',
    );
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(String(fetchMock.mock.calls[2]?.[0])).toMatch(/\/events$/);
  });

  it('shows Admin Studio tab in Navbar only when role is ADMIN', () => {
    const onNavigate = vi.fn();

    const { unmount } = render(
      <AuthProvider>
        <Navbar activeView="events" onNavigate={onNavigate} />
      </AuthProvider>,
    );

    expect(screen.queryByText('Admin Studio')).not.toBeInTheDocument();
    unmount();

    window.localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        id: 'u-admin',
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'ADMIN',
      }),
    );

    render(
      <AuthProvider>
        <Navbar activeView="events" onNavigate={onNavigate} />
      </AuthProvider>,
    );

    expect(screen.getAllByText('Admin Studio').length).toBeGreaterThan(0);
  });
});
