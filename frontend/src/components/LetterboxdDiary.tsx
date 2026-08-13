'use client';

import { useLetterboxd } from '../hooks/useLetterboxd';
import { Film } from 'lucide-react';

export function LetterboxdDiary() {
  const { data: letterboxdData, loading: letterboxdLoading, error: letterboxdError } = useLetterboxd();
  const username = typeof window !== 'undefined' ? localStorage.getItem('letterboxd_user') : null;

  if (!username) return null;

  return (
    <div className="mt-12 space-y-6">
      <h2 className="text-base font-bold uppercase tracking-widest text-white flex items-center gap-2">
        <span className="text-[#00E054]">🎬</span> Recent Letterboxd Diary
      </h2>

      {letterboxdLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex gap-4 p-3 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse">
              <div className="w-14 h-20 bg-zinc-800 rounded-md shrink-0"></div>
              <div className="flex-1 space-y-3 py-1">
                <div className="h-4 bg-zinc-800 rounded w-3/4"></div>
                <div className="h-3 bg-zinc-800 rounded w-1/4"></div>
                <div className="h-3 bg-zinc-800 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      ) : letterboxdError ? (
        <div className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 p-3 rounded">
          Failed to fetch Letterboxd data. Please check your username.
        </div>
      ) : letterboxdData && letterboxdData.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {letterboxdData.slice(0, 10).map((entry, idx) => (
            <a 
              key={idx} 
              href={entry.link} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="group flex gap-4 p-3 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 rounded-xl transition-all duration-200"
            >
              {/* Poster Thumbnail */}
              <div className="w-14 h-20 bg-zinc-800 rounded-md shrink-0 overflow-hidden flex items-center justify-center relative">
                {entry.poster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={entry.poster} alt={entry.title} className="w-full h-full object-cover" />
                ) : (
                  <Film className="w-6 h-6 text-zinc-600" />
                )}
              </div>

              {/* Details */}
              <div className="flex flex-col flex-1 min-w-0 py-0.5 justify-between">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-white font-bold text-base line-clamp-1 truncate">{entry.title}</h3>
                    {entry.year && (
                      <span className="text-zinc-500 text-xs shrink-0">{entry.year}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-auto">
                  {entry.rating ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded">
                      ★ {entry.rating}
                    </span>
                  ) : (
                    <span></span>
                  )}
                  <span className="text-xs text-zinc-500 shrink-0">
                    Watched on {new Date(entry.pubDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="text-xs text-gray-500">No public Letterboxd entries found.</div>
      )}
      
      {letterboxdData && letterboxdData.length > 0 && (
        <div className="text-center pt-2">
          <a href={`https://letterboxd.com/${username}`} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-[#00E054] hover:underline uppercase tracking-widest">
            View full diary on Letterboxd
          </a>
        </div>
      )}
    </div>
  );
}
