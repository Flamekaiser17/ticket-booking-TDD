import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarX2, Sparkles } from 'lucide-react';
import { ApiError, apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { EventItem, EventSearchParams } from '../../types/api';
import { EventCard } from './EventCard';
import { EventCardSkeleton } from './EventCardSkeleton';
import { EventFilterBar } from './EventFilterBar';

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      (filters.category && filters.category !== 'All') ||
      filters.startDate?.trim() ||
      filters.endDate?.trim() ||
      filters.minPrice?.trim() ||
      filters.maxPrice?.trim(),
  );
}

/**
 * Upcoming Events Dashboard with multi-criteria search, skeleton states, and ticket cards.
 */
export function EventsDashboard() {
  const { logout } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFiltered, setIsFiltered] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsFiltered(false);
    try {
      const data = await apiClient.events.listUpcoming();
      setEvents(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load upcoming events.');
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async (filters: EventSearchParams) => {
    if (!hasActiveFilters(filters)) {
      await loadUpcoming();
      return;
    }

    setLoading(true);
    setError(null);
    setIsFiltered(true);
    try {
      const data = await apiClient.events.search(filters);
      setEvents(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to search events.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D2D] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Live Box Office</span>
          </div>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111318]">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-[#5C626E]">
            Browse verified passes across concerts, theatre, conferences, and live sports.
          </p>
        </div>

        {!loading && !error && (
          <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-white border border-[#E6E3DC]">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-mono text-xs font-semibold text-[#111318]">
              {events.length} {events.length === 1 ? 'Event' : 'Events'}
              {isFiltered ? ' Matched' : ' Upcoming'}
            </span>
          </div>
        )}
      </div>

      <EventFilterBar
        loading={loading}
        onSearch={handleSearch}
        onReset={() => void loadUpcoming()}
      />

      {selectedEvent && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white px-4 py-3 text-sm text-[#111318]"
        >
          <span>
            Selected pass <strong className="font-mono">{selectedEvent.eventCode}</strong> —{' '}
            <strong>{selectedEvent.name}</strong>. Ticket checkout modal will connect here next.
          </span>
          <button
            type="button"
            onClick={() => setSelectedEvent(null)}
            className="text-xs font-semibold text-[#FF4D2D] hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadUpcoming()}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }, (_, idx) => (
            <EventCardSkeleton key={idx} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-[#E6E3DC] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#E6E3DC] flex items-center justify-center mx-auto text-[#6B7280]">
            <CalendarX2 className="w-5 h-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#111318]">No upcoming events found</h2>
          <p className="mt-1 text-sm text-[#5C626E]">
            {isFiltered
              ? 'Try widening your date, venue, or price filters.'
              : 'New box-office drops will appear here once published.'}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={() => void loadUpcoming()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#111318] text-white text-xs font-semibold px-4 py-2.5 cursor-pointer"
            >
              Show All Upcoming Events
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookClick={(clicked) => setSelectedEvent(clicked)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
