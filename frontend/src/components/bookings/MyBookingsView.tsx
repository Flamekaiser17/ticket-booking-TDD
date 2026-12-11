import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Ticket,
  TicketCheck,
} from 'lucide-react';
import { ApiError, apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { BookingItem } from '../../types/api';
import { formatEventDateTime, formatINR } from '../../utils/formatters';

interface MyBookingsViewProps {
  onExploreEvents?: () => void;
}

/**
 * Displays the authenticated user's digital booking passes with pre-show cancellation.
 */
export function MyBookingsView({ onExploreEvents }: MyBookingsViewProps) {
  const { logout } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.bookings.myBookings();
      setBookings(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: BookingItem) => {
    setActionError(null);
    setActionNotice(null);
    setCancellingId(booking.id);

    try {
      const updated = await apiClient.bookings.cancel(booking.id);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? {
                ...item,
                status: updated.status,
                event: item.event
                  ? {
                      ...item.event,
                      seatsAvailable: item.event.seatsAvailable + item.tickets,
                    }
                  : undefined,
              }
            : item,
        ),
      );
      setActionNotice(
        `Booking for "${booking.event?.name ?? booking.eventId}" cancelled. ${booking.tickets} seat${booking.tickets === 1 ? '' : 's'} returned.`,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return;
      }
      setActionError(
        err instanceof Error ? err.message : 'Unable to cancel this booking.',
      );
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D2D] font-semibold">
            <TicketCheck className="w-3.5 h-3.5" />
            <span>Digital Pass Wallet</span>
          </div>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111318]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#5C626E]">
            View confirmed passes, price snapshots, and cancel upcoming reservations.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!loading && !error && (
            <>
              <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {confirmedCount} Confirmed
              </span>
              <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-white text-[#5C626E] border border-[#E6E3DC]">
                {cancelledCount} Cancelled
              </span>
            </>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadBookings()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] text-xs font-semibold text-[#111318] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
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
            onClick={() => void loadBookings()}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }, (_, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-5 w-24 rounded bg-[#EFECE5]" />
                <div className="h-5 w-20 rounded-full bg-[#EFECE5]" />
              </div>
              <div className="h-6 w-2/3 rounded bg-[#EFECE5]" />
              <div className="h-4 w-1/2 rounded bg-[#F3F1EB]" />
            </div>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-[#E6E3DC] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#E6E3DC] flex items-center justify-center mx-auto text-[#6B7280]">
            <Ticket className="w-5 h-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#111318]">No bookings yet</h2>
          <p className="mt-1 text-sm text-[#5C626E]">
            Passes you reserve will appear here with instant status and cancellation controls.
          </p>
          {onExploreEvents && (
            <button
              type="button"
              onClick={onExploreEvents}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] text-white text-xs font-semibold px-4 py-2.5 cursor-pointer"
            >
              Explore Upcoming Events
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bookings.map((booking) => {
            const eventDate = booking.event ? new Date(booking.event.dateTime) : null;
            const isUpcoming = eventDate ? eventDate.getTime() > Date.now() : true;
            const canCancel = booking.status === 'CONFIRMED' && isUpcoming;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between ${
                  booking.status === 'CANCELLED'
                    ? 'border-[#E6E3DC] opacity-85'
                    : 'border-[#E6E3DC]'
                }`}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#111318] text-[#FAF9F6]">
                        {booking.event?.eventCode ?? 'PASS'}
                      </span>
                      <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#FAF9F6] border border-[#E6E3DC] text-[#111318]">
                        {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                      </span>
                    </div>

                    <span
                      className={`font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-bold tracking-tight text-[#111318]">
                    {booking.event?.name ?? `Event ${booking.eventId}`}
                  </h2>

                  <div className="mt-3 space-y-1.5 text-xs text-[#4B5563]">
                    {booking.event && (
                      <>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#FF4D2D] shrink-0" />
                          <span className="font-mono">
                            {formatEventDateTime(booking.event.dateTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#111318] shrink-0" />
                          <span>{booking.event.venue}</span>
                        </div>
                      </>
                    )}
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-mono">
                        Booked {formatEventDateTime(booking.bookedAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforated Ticket Stub Footer */}
                <div className="ticket-perforation bg-[#FAF9F6] px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-[#6B7280]">
                      Total Paid
                    </span>
                    <span className="font-mono text-lg font-bold text-[#111318]">
                      {formatINR(booking.totalPrice)}
                    </span>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={() => void handleCancel(booking)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 hover:border-red-300 disabled:opacity-60 text-xs font-semibold text-red-700 transition-colors cursor-pointer"
                    >
                      {isCancelling ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Cancelling...</span>
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#6B7280]">
                      {booking.status === 'CANCELLED' ? 'Cancelled' : 'Event Started'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
