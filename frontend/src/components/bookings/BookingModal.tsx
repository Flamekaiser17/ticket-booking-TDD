import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { ApiError, apiClient } from '../../api/client';
import type { BookingItem, EventItem } from '../../types/api';
import { formatEventDateTime, formatINR } from '../../utils/formatters';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBookingConfirmed: (eventId: string, booking: BookingItem) => void;
  onViewBookings?: () => void;
}

/**
 * Interactive ticket booking modal showing live total pricing and booking confirmation.
 */
export function BookingModal({
  event,
  onClose,
  onBookingConfirmed,
  onViewBookings,
}: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState<string>('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const parsedTickets = Number(ticketsInput);
  const isValidQuantity =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;

  const liveTotal =
    Number.isFinite(parsedTickets) && parsedTickets > 0
      ? Number((parsedTickets * event.ticketPrice).toFixed(2))
      : 0;

  const adjustQuantity = (delta: number) => {
    setError(null);
    const base = Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 1;
    const next = Math.max(1, Math.min(event.seatsAvailable, base + delta));
    setTicketsInput(String(next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setError('Please enter a whole number of at least 1 ticket.');
      return;
    }
    if (parsedTickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available for this event.`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await apiClient.bookings.book(event.id, parsedTickets);
      setConfirmedBooking(booking);
      onBookingConfirmed(event.id, booking);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111318]/60 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#E6E3DC] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[#FAF9F6] border-b border-[#E6E3DC] flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#111318] text-[#FAF9F6]">
              {event.eventCode}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2.5 text-xl font-bold tracking-tight text-[#111318]"
            >
              {confirmedBooking ? 'Booking Confirmed' : event.name}
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close booking modal"
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111318] hover:bg-white border border-transparent hover:border-[#E6E3DC] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-sm text-emerald-900">
                <p className="font-semibold">Your StagePass seats are locked in!</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Confirmation status:{' '}
                  <span className="font-mono font-bold">{confirmedBooking.status}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#5C626E]">Event</span>
                <span className="font-semibold text-[#111318]">{event.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C626E]">Tickets Reserved</span>
                <span className="font-mono font-semibold text-[#111318]">
                  {confirmedBooking.tickets}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#D6D1C7]">
                <span className="font-semibold text-[#111318]">Total Paid Snapshot</span>
                <span className="font-mono text-lg font-bold text-[#111318]">
                  {formatINR(confirmedBooking.totalPrice)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              {onViewBookings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewBookings();
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] text-sm font-semibold text-[#111318] transition-colors cursor-pointer"
                >
                  View My Bookings
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="p-6 space-y-5">
              {/* Event Meta */}
              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 space-y-2 text-xs text-[#4B5563]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#FF4D2D] shrink-0" />
                  <span className="font-mono">{formatEventDateTime(event.dateTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#111318] shrink-0" />
                  <span>{event.venue}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E6E3DC]">
                  <span>
                    Unit Price:{' '}
                    <strong className="font-mono text-[#111318]">
                      {formatINR(event.ticketPrice)}
                    </strong>
                  </span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {event.seatsAvailable} seats available
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Ticket Quantity Selector */}
              <div>
                <label
                  htmlFor="booking-ticket-count"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-2"
                >
                  Select Tickets
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={submitting || parsedTickets <= 1}
                    onClick={() => adjustQuantity(-1)}
                    className="w-10 h-10 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] hover:border-[#111318] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <input
                    id="booking-ticket-count"
                    type="number"
                    min={1}
                    max={event.seatsAvailable}
                    step={1}
                    value={ticketsInput}
                    onChange={(e) => {
                      setError(null);
                      setTicketsInput(e.target.value);
                    }}
                    className="w-24 text-center rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 font-mono text-base font-bold text-[#111318] focus:outline-none focus:border-[#111318]"
                  />

                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={submitting || parsedTickets >= event.seatsAvailable}
                    onClick={() => adjustQuantity(1)}
                    className="w-10 h-10 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] hover:border-[#111318] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Perforated Total & CTA Footer */}
            <div className="ticket-perforation bg-[#FAF9F6] px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-widest text-[#6B7280]">
                  Total Amount
                </span>
                <span data-testid="booking-live-total" className="font-mono text-xl font-bold text-[#111318]">
                  {formatINR(liveTotal)}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] text-xs font-semibold text-[#111318] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !isValidQuantity}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Booking...</span>
                    </>
                  ) : (
                    <>
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Confirm Booking</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
