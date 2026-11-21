export default function MusicLoading() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
      {/* Editorial Spotlight Skeleton */}
      <div className="w-full aspect-[21/9] max-h-[440px] rounded-3xl bg-neutral-900/60 border border-white/5 relative overflow-hidden" />

      {/* Tabs Skeleton */}
      <div className="flex items-center gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 w-28 bg-neutral-900/60 rounded-xl border border-white/5" />
        ))}
      </div>

      {/* Music Grid Skeleton */}
      <div className="space-y-4">
        <div className="h-6 bg-white/10 rounded w-44" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="bg-neutral-900/40 rounded-xl p-3 border border-white/5 space-y-2.5">
              <div className="aspect-square bg-white/5 rounded-lg w-full" />
              <div className="h-3.5 bg-white/10 rounded w-3/4" />
              <div className="h-2.5 bg-white/5 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

