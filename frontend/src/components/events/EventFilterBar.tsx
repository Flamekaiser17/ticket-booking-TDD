import { useState, type FormEvent } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { EventSearchParams } from '../../types/api';

const CATEGORIES = [
  'All',
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Music',
  'Tech',
  'Comedy',
];

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: 'All',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

interface EventFilterBarProps {
  loading: boolean;
  onSearch: (filters: EventSearchParams) => void;
  onReset: () => void;
}

/**
 * Multi-criteria search and filter bar for discovering upcoming events.
 */
export function EventFilterBar({ loading, onSearch, onReset }: EventFilterBarProps) {
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateField = <K extends keyof EventSearchParams>(field: K, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E6E3DC] rounded-2xl p-4 sm:p-5 shadow-2xs"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4">
          <label
            htmlFor="filter-name"
            className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
          >
            Event Name
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-name"
              type="text"
              value={filters.name ?? ''}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Search concert, keynote, play..."
              className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] pl-9 pr-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111318] focus:bg-white"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="filter-venue"
            className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="City, hall, arena..."
            className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111318] focus:bg-white"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="filter-category"
            className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? 'All'}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] focus:outline-none focus:border-[#111318] focus:bg-white cursor-pointer"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-end gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] disabled:opacity-60 text-white text-sm font-semibold py-2 px-3.5 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            aria-label="Toggle date and price filters"
            className={`inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              showAdvanced
                ? 'bg-[#111318] text-white border-[#111318]'
                : 'bg-[#FAF9F6] text-[#111318] border-[#E6E3DC] hover:border-[#111318]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">More</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E6E3DC] bg-white hover:border-[#111318] px-3 py-2 text-xs font-semibold text-[#111318] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-4 pt-4 border-t border-[#E6E3DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="filter-start-date"
              className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
            >
              Start Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => updateField('startDate', e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] font-mono focus:outline-none focus:border-[#111318] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
            >
              End Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => updateField('endDate', e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] font-mono focus:outline-none focus:border-[#111318] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="filter-min-price"
              className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
            >
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => updateField('minPrice', e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] font-mono focus:outline-none focus:border-[#111318] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="filter-max-price"
              className="block font-mono text-[10px] uppercase tracking-wider text-[#6B7280] mb-1"
            >
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              value={filters.maxPrice ?? ''}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              placeholder="5000"
              className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111318] font-mono focus:outline-none focus:border-[#111318] focus:bg-white"
            />
          </div>
        </div>
      )}
    </form>
  );
}
