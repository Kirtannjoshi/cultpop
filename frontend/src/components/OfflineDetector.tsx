'use client';

import { useState, useEffect } from 'react';
import { WifiOff, Wifi, RotateCw } from 'lucide-react';

export function OfflineDetector() {
  const [isOffline, setIsOffline] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    // Initial check
    if (typeof window !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
    }

    const handleOffline = () => {
      setIsOffline(true);
      setShowReconnected(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleRetry = () => {
    if (navigator.onLine) {
      window.location.reload();
    } else {
      setIsOffline(true);
    }
  };

  return (
    <>
      {/* Offline Status Banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 w-full bg-gradient-to-r from-amber-600 via-amber-700 to-amber-600 text-black px-4 py-2 shadow-xl border-b border-amber-400/40 animate-slideDown"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 flex-shrink-0 animate-pulse text-black" />
              <span>
                You are currently offline. CultPop is serving cached shell and saved library entries.
              </span>
            </div>
            <button
              onClick={handleRetry}
              className="px-2.5 py-1 rounded-lg bg-black text-amber-300 hover:bg-neutral-900 transition flex items-center gap-1.5 text-xs font-mono tracking-wider cursor-pointer flex-shrink-0"
            >
              <RotateCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {/* Connection Restored Floating Toast */}
      {showReconnected && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-neutral-900 border border-emerald-500/40 text-emerald-400 text-xs font-semibold shadow-2xl backdrop-blur-xl animate-fadeIn"
        >
          <Wifi className="w-4 h-4 text-emerald-400" />
          <span>Connection restored • Synchronizing live data</span>
        </div>
      )}
    </>
  );
}

