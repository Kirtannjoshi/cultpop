'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { WifiOff, RotateCw, Bookmark, Sparkles, Home } from 'lucide-react';

export default function OfflinePage() {
  const [offlineStats, setOfflineStats] = useState<{
    watchedCount: number;
    readCount: number;
    gamesCount: number;
  }>({ watchedCount: 0, readCount: 0, gamesCount: 0 });

  useEffect(() => {
    // Read local cache counts from localStorage
    try {
      const watched = JSON.parse(localStorage.getItem('watched_movies') || '[]');
      const books = JSON.parse(localStorage.getItem('watched_books') || '[]');
      const games = JSON.parse(localStorage.getItem('watchlist_games') || '[]');

      setOfflineStats({
        watchedCount: Array.isArray(watched) ? watched.length : 0,
        readCount: Array.isArray(books) ? books.length : 0,
        gamesCount: Array.isArray(games) ? games.length : 0,
      });
    } catch {}
  }, []);

  const handleRetry = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 text-center max-w-xl mx-auto space-y-8">
      {/* Offline Radar Icon */}
      <div className="relative">
        <div className="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full" />
        <div className="relative w-20 h-20 rounded-3xl bg-neutral-900 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 shadow-2xl">
          <WifiOff className="w-10 h-10 animate-pulse" />
        </div>
      </div>

      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono uppercase tracking-widest text-amber-400 font-bold">
          Offline Shell Active
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
          No Internet Signal
        </h1>
        <p className="text-sm text-neutral-400 max-w-md mx-auto leading-relaxed">
          You are currently browsing offline. The page you requested has not been cached yet, but your personal cultural logs are safely stored locally.
        </p>
      </div>

      {/* Local Offline Archive Status */}
      {(offlineStats.watchedCount > 0 || offlineStats.readCount > 0 || offlineStats.gamesCount > 0) && (
        <div className="w-full p-4 rounded-2xl bg-neutral-900/60 border border-white/5 space-y-2 text-left">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-[#E5A93C] font-semibold">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Available in Local Device Cache</span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
            <div className="p-2 rounded-xl bg-white/5 border border-white/5">
              <span className="text-base font-bold text-white block">{offlineStats.watchedCount}</span>
              <span className="text-[10px] text-neutral-400">Films</span>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/5">
              <span className="text-base font-bold text-white block">{offlineStats.readCount}</span>
              <span className="text-[10px] text-neutral-400">Books</span>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/5">
              <span className="text-base font-bold text-white block">{offlineStats.gamesCount}</span>
              <span className="text-[10px] text-neutral-400">Games</span>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          onClick={handleRetry}
          className="px-5 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-lg"
        >
          <RotateCw className="w-4 h-4" />
          <span>Try Reconnecting</span>
        </button>
        <Link
          href="/library"
          className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs uppercase tracking-wider transition-all border border-white/10 flex items-center gap-2"
        >
          <Bookmark className="w-4 h-4 text-amber-400" />
          <span>Open My Library</span>
        </Link>
        <Link
          href="/"
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white font-semibold text-xs uppercase tracking-wider transition-all"
        >
          <Home className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

