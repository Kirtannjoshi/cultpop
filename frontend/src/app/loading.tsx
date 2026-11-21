export default function RootLoading() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 animate-pulse">
      {/* Hero Banner Skeleton */}
      <div className="w-full aspect-[21/9] max-h-[460px] rounded-3xl bg-neutral-900/60 border border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent animate-shimmer" />
      </div>

      {/* Media Carousel 1 Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-6 bg-white/10 rounded w-48" />
          <div className="h-4 bg-white/5 rounded w-20" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-neutral-900/50 rounded-2xl border border-white/5 overflow-hidden" />
          ))}
        </div>
      </div>

      {/* Media Carousel 2 Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-6 bg-white/10 rounded w-40" />
          <div className="h-4 bg-white/5 rounded w-20" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-square bg-neutral-900/50 rounded-2xl border border-white/5 overflow-hidden" />
          ))}
        </div>
      </div>
    </div>
  );
}

