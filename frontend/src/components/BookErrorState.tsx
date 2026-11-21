'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookX, RefreshCw, ArrowLeft, Compass, Search } from 'lucide-react';

interface BookErrorStateProps {
  id: string;
}

export function BookErrorState({ id }: BookErrorStateProps) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = () => {
    setRetrying(true);
    // Refresh server components
    router.refresh();
    setTimeout(() => {
      window.location.reload();
    }, 300);
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#181512]/90 border border-[#3A332B] rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-2xl backdrop-blur-xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FF4B2B]/10 border border-[#FF4B2B]/20 flex items-center justify-center text-[#FF4B2B]">
          <BookX className="w-8 h-8 stroke-[1.75]" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#F2EDE4] tracking-tight">
            Book Details Unavailable
          </h1>
          <p className="text-xs text-[#8C857A] leading-relaxed">
            We attempted to resolve title metadata across Google Books, Open Library, The New York Times, and Comic Vine, but no record could be loaded for:
          </p>
          <div className="inline-block px-3 py-1 bg-black/40 border border-white/5 rounded-lg text-xs font-mono text-[#E5A93C] break-all max-w-full">
            {id}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={handleRetry}
            disabled={retrying}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] bg-[#FF4B2B] hover:bg-[#FF6245] text-white text-xs font-semibold rounded-xl transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
            <span>{retrying ? 'Retrying...' : 'Retry Fetch'}</span>
          </button>

          <Link
            href="/books"
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] bg-white/5 hover:bg-white/10 border border-white/10 text-[#F2EDE4] text-xs font-medium rounded-xl transition flex items-center justify-center gap-2 active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Books Hub</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-4 text-xs text-[#8C857A]">
          <Link
            href="/books/charts"
            className="flex items-center gap-1 hover:text-[#F2EDE4] transition"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Browse Bestsellers</span>
          </Link>
          <span>•</span>
          <Link
            href="/explore"
            className="flex items-center gap-1 hover:text-[#F2EDE4] transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search CultPop</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

