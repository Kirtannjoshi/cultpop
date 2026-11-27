'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function WatchlistRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/library');
  }, [router]);

  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
      <span className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-widest">Redirecting to Library...</span>
    </div>
  );
}
