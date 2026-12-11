/**
 * Skeleton placeholder card matching the ticket-stub layout while events load.
 */
export function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden animate-pulse"
    >
      <div className="p-6 space-y-4">
        <div className="flex justify-between">
          <div className="h-5 w-24 rounded-md bg-[#EFECE5]" />
          <div className="h-5 w-16 rounded-full bg-[#EFECE5]" />
        </div>
        <div className="h-6 w-3/4 rounded-md bg-[#EFECE5]" />
        <div className="space-y-2">
          <div className="h-3.5 w-1/2 rounded bg-[#F3F1EB]" />
          <div className="h-3.5 w-2/3 rounded bg-[#F3F1EB]" />
        </div>
        <div className="pt-2">
          <div className="h-1.5 w-full rounded-full bg-[#EFECE5]" />
        </div>
      </div>
      <div className="px-6 py-4 bg-[#FAF9F6] border-t border-dashed border-[#E6E3DC] flex items-center justify-between">
        <div className="h-6 w-20 rounded bg-[#EFECE5]" />
        <div className="h-9 w-28 rounded-xl bg-[#EFECE5]" />
      </div>
    </div>
  );
}
