import Link from 'next/link';
import { Film, Music2, Gamepad2, BookOpen, Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-16 text-center">
      {/* 404 Glow Badge */}
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-[#E5A93C]/20 blur-2xl rounded-full" />
        <span className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono tracking-widest text-[#E5A93C] uppercase font-bold">
          Error 404 • Artifact Missing
        </span>
      </div>

      <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight mb-3">
        Lost in the Archive
      </h1>
      <p className="text-base text-neutral-400 max-w-md mx-auto mb-8 leading-relaxed">
        The cultural artifact, review, or page you are searching for has not been logged or may have moved to a different coordinate.
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          <span>Return Home</span>
        </Link>
        <Link
          href="/search"
          className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs uppercase tracking-wider transition-all"
        >
          Search CultPop
        </Link>
      </div>

      {/* Quick Category Hub Suggestions */}
      <div className="border-t border-white/5 pt-8 max-w-lg w-full">
        <span className="text-xs font-mono uppercase tracking-wider text-neutral-500 mb-4 block">
          Or jump into an active archive:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-medium">
          <Link
            href="/"
            className="p-3 rounded-xl bg-neutral-900/60 border border-white/5 hover:border-white/20 text-neutral-300 hover:text-white flex flex-col items-center gap-1.5 transition"
          >
            <Film className="w-4 h-4 text-rose-400" />
            <span>Cinema</span>
          </Link>
          <Link
            href="/music"
            className="p-3 rounded-xl bg-neutral-900/60 border border-white/5 hover:border-white/20 text-neutral-300 hover:text-white flex flex-col items-center gap-1.5 transition"
          >
            <Music2 className="w-4 h-4 text-emerald-400" />
            <span>Music</span>
          </Link>
          <Link
            href="/games"
            className="p-3 rounded-xl bg-neutral-900/60 border border-white/5 hover:border-white/20 text-neutral-300 hover:text-white flex flex-col items-center gap-1.5 transition"
          >
            <Gamepad2 className="w-4 h-4 text-blue-400" />
            <span>Games</span>
          </Link>
          <Link
            href="/books"
            className="p-3 rounded-xl bg-neutral-900/60 border border-white/5 hover:border-white/20 text-neutral-300 hover:text-white flex flex-col items-center gap-1.5 transition"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Books</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

