import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  PlusCircle,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError, apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { CreateEventPayload, EventItem } from '../../types/api';
import { formatEventDateTime, formatINR } from '../../utils/formatters';

const EVENT_CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Music',
  'Tech',
  'Comedy',
];

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTimeLocal: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_CREATE_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'Concert',
  dateTimeLocal: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function validateEventForm(form: EventFormState): {
  error?: string;
  payload?: CreateEventPayload;
} {
  if (!form.eventCode.trim()) return { error: 'Event code is required.' };
  if (!form.name.trim()) return { error: 'Event name is required.' };
  if (!form.venue.trim()) return { error: 'Venue is required.' };
  if (!form.category.trim()) return { error: 'Category is required.' };

  const parsedDate = new Date(form.dateTimeLocal);
  if (!form.dateTimeLocal || Number.isNaN(parsedDate.getTime())) {
    return { error: 'Please select a valid date and time.' };
  }
  if (parsedDate.getTime() <= Date.now()) {
    return { error: 'Event date and time must be in the future.' };
  }

  const price = Number(form.ticketPrice);
  if (form.ticketPrice.trim() === '' || !Number.isFinite(price) || price < 0) {
    return { error: 'Ticket price must be a non-negative number.' };
  }

  const seats = Number(form.seatsAvailable);
  if (
    form.seatsAvailable.trim() === '' ||
    !Number.isInteger(seats) ||
    seats < 0
  ) {
    return { error: 'Seats available must be a non-negative whole number.' };
  }

  return {
    payload: {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: parsedDate.toISOString(),
      ticketPrice: price,
      seatsAvailable: seats,
    },
  };
}

/**
 * Admin Studio for creating, editing, deleting upcoming events and replenishing seats.
 */
export function AdminStudioView() {
  const { logout } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create form state
  const [createForm, setCreateForm] = useState<EventFormState>(INITIAL_CREATE_FORM);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit modal state
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editForm, setEditForm] = useState<EventFormState>(INITIAL_CREATE_FORM);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Add seats inline state
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<string>('10');
  const [submittingSeats, setSubmittingSeats] = useState(false);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAuthRedirect = useCallback(
    (err: unknown): boolean => {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return true;
      }
      return false;
    },
    [logout],
  );

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiClient.events.listUpcoming();
      setEvents(data);
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setLoadError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [handleAuthRedirect]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setStatusNotice(null);

    const { error, payload } = validateEventForm(createForm);
    if (error || !payload) {
      setCreateError(error ?? 'Invalid event details.');
      return;
    }

    setCreating(true);
    try {
      const created = await apiClient.events.create(payload);
      setEvents((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
        ),
      );
      setCreateForm(INITIAL_CREATE_FORM);
      setStatusNotice(`Created "${created.name}" (${created.eventCode}).`);
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setCreateError(err instanceof Error ? err.message : 'Unable to create event.');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (event: EventItem) => {
    setEditError(null);
    setEditingEvent(event);
    setEditForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTimeLocal: toDateTimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setEditError(null);

    const { error, payload } = validateEventForm(editForm);
    if (error || !payload) {
      setEditError(error ?? 'Invalid event details.');
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await apiClient.events.update(editingEvent.id, payload);
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      setStatusNotice(`Updated "${updated.name}" (${updated.eventCode}).`);
      setEditingEvent(null);
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setEditError(err instanceof Error ? err.message : 'Unable to update event.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddSeatsSubmit = async (event: EventItem) => {
    setActionError(null);
    setStatusNotice(null);

    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) {
      setActionError('Please enter a whole number of at least 1 seat to add.');
      return;
    }

    setSubmittingSeats(true);
    try {
      const updated = await apiClient.events.addSeats(event.id, count);
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      setAddingSeatsId(null);
      setSeatsToAdd('10');
      setStatusNotice(
        `Added ${count} seat${count === 1 ? '' : 's'} to "${updated.name}". Now ${updated.seatsAvailable} available.`,
      );
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setActionError(err instanceof Error ? err.message : 'Unable to add seats.');
    } finally {
      setSubmittingSeats(false);
    }
  };

  const handleDeleteConfirm = async (event: EventItem) => {
    setActionError(null);
    setStatusNotice(null);
    setDeletingId(event.id);
    try {
      await apiClient.events.delete(event.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id));
      setConfirmDeleteId(null);
      setStatusNotice(`Deleted "${event.name}" (${event.eventCode}).`);
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setActionError(err instanceof Error ? err.message : 'Unable to delete event.');
    } finally {
      setDeletingId(null);
    }
  };

  const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D2D] font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Box-Office Management</span>
          </div>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111318]">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-[#5C626E]">
            Publish upcoming passes, update schedules, replenish seat capacity, or remove events.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!loading && !loadError && (
            <>
              <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-[#E6E3DC] text-[#111318]">
                {events.length} Events
              </span>
              <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                {totalSeats} Total Seats
              </span>
            </>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadEvents()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] text-xs font-semibold text-[#111318] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Event Form */}
        <div className="lg:col-span-5 bg-white border border-[#E6E3DC] rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center gap-2 pb-4 border-b border-[#E6E3DC]">
            <PlusCircle className="w-4 h-4 text-[#FF4D2D]" />
            <h2 className="text-lg font-bold tracking-tight text-[#111318]">
              Publish New Event
            </h2>
          </div>

          {createError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreateSubmit} noValidate className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="create-event-code"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Event Code
                </label>
                <input
                  id="create-event-code"
                  type="text"
                  value={createForm.eventCode}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, eventCode: e.target.value }))
                  }
                  placeholder="EVT-CON-101"
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="create-category"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Category
                </label>
                <select
                  id="create-category"
                  value={createForm.category}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white cursor-pointer"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="create-name"
                className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
              >
                Event Name
              </label>
              <input
                id="create-name"
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Midnight Philharmonic Gala"
                className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="create-venue"
                className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
              >
                Venue
              </label>
              <input
                id="create-venue"
                type="text"
                value={createForm.venue}
                onChange={(e) => setCreateForm((p) => ({ ...p, venue: e.target.value }))}
                placeholder="NCPA Theatre, Mumbai"
                className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="create-datetime"
                className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
              >
                Date &amp; Time
              </label>
              <input
                id="create-datetime"
                type="datetime-local"
                value={createForm.dateTimeLocal}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, dateTimeLocal: e.target.value }))
                }
                className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="create-price"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Ticket Price (₹)
                </label>
                <input
                  id="create-price"
                  type="number"
                  min="0"
                  step="any"
                  value={createForm.ticketPrice}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, ticketPrice: e.target.value }))
                  }
                  placeholder="1500"
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="create-seats"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Seats Available
                </label>
                <input
                  id="create-seats"
                  type="number"
                  min="0"
                  step="1"
                  value={createForm.seatsAvailable}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, seatsAvailable: e.target.value }))
                  }
                  placeholder="120"
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] disabled:opacity-60 text-white text-sm font-semibold py-2.5 px-4 transition-colors cursor-pointer"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing Event...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Create Event</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Events Inventory List */}
        <div className="lg:col-span-7 space-y-4">
          {loadError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadEvents()}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="bg-white border border-[#E6E3DC] rounded-2xl p-5 animate-pulse space-y-3"
                >
                  <div className="h-5 w-32 rounded bg-[#EFECE5]" />
                  <div className="h-5 w-2/3 rounded bg-[#EFECE5]" />
                </div>
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="bg-white border border-[#E6E3DC] rounded-2xl p-10 text-center">
              <h2 className="text-lg font-bold text-[#111318]">No upcoming events yet</h2>
              <p className="mt-1 text-sm text-[#5C626E]">
                Use the Publish New Event form to add your first listing.
              </p>
            </div>
          ) : (
            events.map((event) => {
              const isAddingSeats = addingSeatsId === event.id;
              const isConfirmingDelete = confirmDeleteId === event.id;
              const isDeleting = deletingId === event.id;

              return (
                <article
                  key={event.id}
                  className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#111318] text-[#FAF9F6]">
                          {event.eventCode}
                        </span>
                        <span className="font-mono text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E6E3DC] text-[#4B5563]">
                          {event.category}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-bold text-[#111318]">{event.name}</h3>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4B5563]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#FF4D2D]" />
                          <span className="font-mono">{formatEventDateTime(event.dateTime)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#111318]" />
                          <span>{event.venue}</span>
                        </span>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="block font-mono text-lg font-bold text-[#111318]">
                        {formatINR(event.ticketPrice)}
                      </span>
                      <span className="font-mono text-xs font-semibold text-emerald-700">
                        {event.seatsAvailable} seats left
                      </span>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="pt-3 border-t border-dashed border-[#E6E3DC] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(event)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] hover:border-[#111318] text-xs font-semibold text-[#111318] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setAddingSeatsId(isAddingSeats ? null : event.id);
                          setSeatsToAdd('10');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] hover:border-[#111318] text-xs font-semibold text-[#111318] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Seats</span>
                      </button>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDeleteConfirm(event)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                        >
                          {isDeleting ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Deleting...</span>
                            </>
                          ) : (
                            <span>Confirm Delete</span>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 rounded-xl border border-[#E6E3DC] bg-white text-xs font-semibold text-[#111318] cursor-pointer"
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setConfirmDeleteId(event.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  {/* Inline Add Seats Drawer */}
                  {isAddingSeats && (
                    <div className="rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <label
                          htmlFor={`add-seats-${event.id}`}
                          className="text-xs font-semibold text-[#111318]"
                        >
                          Seats to add:
                        </label>
                        <input
                          id={`add-seats-${event.id}`}
                          type="number"
                          min={1}
                          step={1}
                          value={seatsToAdd}
                          onChange={(e) => setSeatsToAdd(e.target.value)}
                          className="w-24 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-sm font-mono text-[#111318]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submittingSeats}
                          onClick={() => void handleAddSeatsSubmit(event)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111318] hover:bg-[#272B35] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                        >
                          {submittingSeats ? 'Adding...' : 'Confirm Seats'}
                        </button>
                        <button
                          type="button"
                          disabled={submittingSeats}
                          onClick={() => setAddingSeatsId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#E6E3DC] bg-white text-xs font-semibold text-[#4B5563] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Edit Event Modal */}
      {editingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111318]/60 backdrop-blur-xs"
          onClick={() => {
            if (!savingEdit) setEditingEvent(null);
          }}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#E6E3DC] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#E6E3DC] flex items-center justify-between">
              <h2 id="edit-event-title" className="text-lg font-bold text-[#111318]">
                Edit Event — <span className="font-mono">{editingEvent.eventCode}</span>
              </h2>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingEvent(null)}
                aria-label="Close edit modal"
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111318] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} noValidate className="p-6 space-y-3.5">
              {editError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-event-code"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                  >
                    Event Code
                  </label>
                  <input
                    id="edit-event-code"
                    type="text"
                    value={editForm.eventCode}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, eventCode: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-category"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="edit-category"
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318]"
                  >
                    {!EVENT_CATEGORIES.includes(editForm.category) && (
                      <option value={editForm.category}>{editForm.category}</option>
                    )}
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-name"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Event Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-venue"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Venue
                </label>
                <input
                  id="edit-venue"
                  type="text"
                  value={editForm.venue}
                  onChange={(e) => setEditForm((p) => ({ ...p, venue: e.target.value }))}
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-datetime"
                  className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                >
                  Date &amp; Time
                </label>
                <input
                  id="edit-datetime"
                  type="datetime-local"
                  value={editForm.dateTimeLocal}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, dateTimeLocal: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-price"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                  >
                    Ticket Price (₹)
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    min="0"
                    step="any"
                    value={editForm.ticketPrice}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, ticketPrice: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-seats"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
                  >
                    Seats Available
                  </label>
                  <input
                    id="edit-seats"
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.seatsAvailable}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, seatsAvailable: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm font-mono text-[#111318]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 rounded-xl border border-[#E6E3DC] bg-white text-xs font-semibold text-[#111318] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
