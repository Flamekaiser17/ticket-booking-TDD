import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { AdminStudioView } from './AdminStudioView';

function futureIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function futureDateTimeLocal(days: number): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

describe('AdminStudioView', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt-token');
    window.localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        id: 'u-admin',
        name: 'Admin Studio User',
        email: 'admin@example.com',
        role: 'ADMIN',
      }),
    );
    vi.restoreAllMocks();
  });

  it('creates an event and adds it to the inventory list', async () => {
    const dt = futureIso(10);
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
          JSON.stringify({
            id: 'evt-new',
            eventCode: 'EVT-NEW-101',
            name: 'Synthwave Live',
            venue: 'Mehboob Studio',
            category: 'Concert',
            dateTime: dt,
            ticketPrice: 1800,
            seatsAvailable: 90,
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <AdminStudioView />
      </AuthProvider>,
    );

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Event Code'), {
      target: { value: 'EVT-NEW-101' },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'Concert' },
    });
    fireEvent.change(screen.getByLabelText('Event Name'), {
      target: { value: 'Synthwave Live' },
    });
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Mehboob Studio' },
    });
    fireEvent.change(screen.getByLabelText('Date & Time'), {
      target: { value: futureDateTimeLocal(10) },
    });
    fireEvent.change(screen.getByLabelText('Ticket Price (₹)'), {
      target: { value: '1800' },
    });
    fireEvent.change(screen.getByLabelText('Seats Available'), {
      target: { value: '90' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Created "Synthwave Live" (EVT-NEW-101).',
      );
    });

    expect(screen.getByText('EVT-NEW-101')).toBeInTheDocument();
    expect(screen.getByText('90 seats left')).toBeInTheDocument();

    const postBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(postBody).toMatchObject({
      eventCode: 'EVT-NEW-101',
      name: 'Synthwave Live',
      venue: 'Mehboob Studio',
      category: 'Concert',
      ticketPrice: 1800,
      seatsAvailable: 90,
    });
  });

  it('displays client validation errors and backend 409 duplicate eventCode errors', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'Event with code "EVT-DUP-01" already exists' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <AdminStudioView />
      </AuthProvider>,
    );

    await screen.findByText('No upcoming events yet');

    // Submit empty form -> client validation error
    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Event code is required.');

    // Fill valid form -> backend 409
    fireEvent.change(screen.getByLabelText('Event Code'), {
      target: { value: 'EVT-DUP-01' },
    });
    fireEvent.change(screen.getByLabelText('Event Name'), {
      target: { value: 'Duplicate Show' },
    });
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Main Hall' },
    });
    fireEvent.change(screen.getByLabelText('Date & Time'), {
      target: { value: futureDateTimeLocal(5) },
    });
    fireEvent.change(screen.getByLabelText('Ticket Price (₹)'), {
      target: { value: '500' },
    });
    fireEvent.change(screen.getByLabelText('Seats Available'), {
      target: { value: '40' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Event with code "EVT-DUP-01" already exists',
      );
    });
  });

  it('replenishes seats via Add Seats and updates seatsAvailable immediately', async () => {
    const dt = futureIso(7);
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'evt-seats',
              eventCode: 'EVT-SEAT-01',
              name: 'Comedy Special',
              venue: 'Habitat',
              category: 'Comedy',
              dateTime: dt,
              ticketPrice: 600,
              seatsAvailable: 12,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'evt-seats',
            eventCode: 'EVT-SEAT-01',
            name: 'Comedy Special',
            venue: 'Habitat',
            category: 'Comedy',
            dateTime: dt,
            ticketPrice: 600,
            seatsAvailable: 37,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <AdminStudioView />
      </AuthProvider>,
    );

    expect(await screen.findByText('12 seats left')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Seats' }));
    fireEvent.change(screen.getByLabelText('Seats to add:'), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Seats' }));

    await waitFor(() => {
      expect(screen.getByText('37 seats left')).toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent('Added 25 seats');
  });

  it('edits an existing event via Edit modal and updates the list', async () => {
    const dt = futureIso(9);
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'evt-edit',
              eventCode: 'EVT-ED-01',
              name: 'Original Title',
              venue: 'Old Venue',
              category: 'Theatre',
              dateTime: dt,
              ticketPrice: 400,
              seatsAvailable: 50,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'evt-edit',
            eventCode: 'EVT-ED-01',
            name: 'Revised Gala',
            venue: 'Grand Theatre',
            category: 'Theatre',
            dateTime: dt,
            ticketPrice: 950,
            seatsAvailable: 50,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <AuthProvider>
        <AdminStudioView />
      </AuthProvider>,
    );

    expect(await screen.findByText('Original Title')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const nameInputs = screen.getAllByLabelText('Event Name');
    const modalNameInput = nameInputs[nameInputs.length - 1]!;
    fireEvent.change(modalNameInput, { target: { value: 'Revised Gala' } });

    const venueInputs = screen.getAllByLabelText('Venue');
    fireEvent.change(venueInputs[venueInputs.length - 1]!, {
      target: { value: 'Grand Theatre' },
    });

    const priceInputs = screen.getAllByLabelText('Ticket Price (₹)');
    fireEvent.change(priceInputs[priceInputs.length - 1]!, {
      target: { value: '950' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Revised Gala')).toBeInTheDocument();
    expect(screen.getByText('Grand Theatre')).toBeInTheDocument();
    expect(screen.getByText('₹950')).toBeInTheDocument();
  });

  it('deletes an event after confirmation and handles 404 error cleanly', async () => {
    const dt = futureIso(12);
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'evt-del-1',
              eventCode: 'EVT-DEL-01',
              name: 'Removable Event',
              venue: 'Stage A',
              category: 'Sports',
              dateTime: dt,
              ticketPrice: 700,
              seatsAvailable: 30,
            },
            {
              id: 'evt-del-2',
              eventCode: 'EVT-DEL-02',
              name: 'Missing Event',
              venue: 'Stage B',
              category: 'Tech',
              dateTime: dt,
              ticketPrice: 900,
              seatsAvailable: 20,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Event deleted successfully' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Event not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    render(
      <AuthProvider>
        <AdminStudioView />
      </AuthProvider>,
    );

    expect(await screen.findByText('Removable Event')).toBeInTheDocument();

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButtons[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(screen.queryByText('Removable Event')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent('Deleted "Removable Event"');

    // Second event returns 404
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Event not found');
    });
  });
});
