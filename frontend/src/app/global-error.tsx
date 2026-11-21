'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('CultPop Global Application Error:', error);
  }, [error]);

  return (
    <html lang="en" className="dark bg-[#0B0A09] text-[#F2EDE4]">
      <body className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 p-8 rounded-3xl bg-neutral-950/80 border border-red-500/20 shadow-2xl backdrop-blur-xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Application Signal Interrupted
            </h1>
            <p className="text-sm text-neutral-400">
              A system fault prevented this view from rendering. Your logged taste profile and local storage are secure.
            </p>
          </div>

          {error.digest && (
            <div className="text-[11px] font-mono text-neutral-500 bg-black/40 px-3 py-1.5 rounded-lg border border-white/5 break-all">
              Error Digest: {error.digest}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => reset()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <RotateCw className="w-4 h-4" />
              <span>Retry Component</span>
            </button>
            <a
              href="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold text-xs uppercase tracking-wider transition-all border border-white/10 flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Home Safe</span>
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

