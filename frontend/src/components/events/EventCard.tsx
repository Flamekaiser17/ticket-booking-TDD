import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventItem } from '../../types/api';
import { formatEventDateTime, formatINR } from '../../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick?: (event: EventItem) => void;
}

function getAvailabilityMeta(seatsAvailable: number, hasStarted: boolean) {
  if (hasStarted) {
    return {
      badgeText: 'Started',
      badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
      barClass: 'bg-stone-300',
      meterPercent: 0,
    };
  }
  if (seatsAvailable === 0) {
    return {
      badgeText: 'Sold Out',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
      barClass: 'bg-red-500',
      meterPercent: 0,
    };
  }
  if (seatsAvailable <= 15) {
    return {
      badgeText: `${seatsAvailable} left`,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      barClass: 'bg-amber-500',
      meterPercent: Math.max(12, Math.min(100, Math.round((seatsAvailable / 100) * 100))),
    };
  }
  return {
    badgeText: `${seatsAvailable} seats`,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barClass: 'bg-emerald-600',
    meterPercent: Math.max(20, Math.min(100, Math.round((seatsAvailable / 150) * 100))),
  };
}

/**
 * Editorial ticket-stub card displaying event metadata, seat meter, and booking CTA.
 */
export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable === 0;
  const isDisabled = hasStarted || isSoldOut;

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  const availability = getAvailabilityMeta(event.seatsAvailable, hasStarted);

  return (
    <article className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden flex flex-col justify-between transition-all hover:border-[#CFC9BE] hover:shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#111318] text-[#FAF9F6]">
            {event.eventCode}
          </span>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#FAF9F6] text-[#4B5563] border border-[#E6E3DC]">
            {event.category}
          </span>
        </div>

        <h3 className="mt-4 text-lg font-bold tracking-tight text-[#111318] leading-snug">
          {event.name}
        </h3>

        <div className="mt-3.5 space-y-2 text-xs text-[#4B5563]">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#FF4D2D] shrink-0" />
            <span className="font-mono">{formatEventDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#111318] shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        {/* Seat Availability Meter */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#6B7280] font-medium">Availability</span>
            <span
              className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full border ${availability.badgeClass}`}
            >
              {availability.badgeText}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EFECE5] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${availability.barClass}`}
              style={{ width: `${availability.meterPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Perforated Ticket Stub Footer */}
      <div className="ticket-perforation bg-[#FAF9F6] px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-widest text-[#6B7280]">
            Ticket Price
          </span>
          <span className="font-mono text-lg font-bold text-[#111318]">
            {formatINR(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick?.(event)}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
            isDisabled
              ? 'bg-[#E6E3DC] text-[#6B7280] cursor-not-allowed'
              : 'bg-[#FF4D2D] hover:bg-[#E63E20] text-white cursor-pointer'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </article>
  );
}
