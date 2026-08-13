'use client';

import { useState } from 'react';
import { MovieGrid } from './MovieGrid';
import { PersonalizedRecommendations } from './PersonalizedRecommendations';
import { MusicHub } from './MusicHub';
import { BookOpen, Gamepad2 } from 'lucide-react';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

interface DiscoverHubProps {
  trendingMovies: Movie[];
  newReleases: Movie[];
}

export function DiscoverHub({ trendingMovies, newReleases }: DiscoverHubProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<'movies' | 'music' | 'books' | 'games'>('movies');

  const mediaTabs = [
    { id: 'movies', label: 'Movies & TV' },
    { id: 'music', label: 'Music & Soundtracks' },
    { id: 'books', label: 'Books & Scripts' },
    { id: 'games', label: 'Video Games' }
  ] as const;

  return (
    <div className="flex flex-col gap-8 pb-20 animate-fadeIn">
      <div className="w-full px-6 sm:px-8 lg:px-16 pt-4 sticky top-0 z-20">
        <div className="flex flex-row items-center gap-2.5 overflow-x-auto scrollbar-hide py-2 px-1 w-full">
          {mediaTabs.map((tab) => {
            const isActive = activeMediaTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMediaTab(tab.id)}
                className={`px-5 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-full border outline-none cursor-pointer flex-shrink-0 ${
                  isActive
                    ? 'text-black bg-[#E8FF00] border-[#E8FF00] shadow-[0_0_12px_rgba(232,255,0,0.3)]'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/40 border-white/5 hover:border-white/10'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="animate-fadeIn">
        {activeMediaTab === 'movies' && (
          <div className="flex flex-col gap-12 md:gap-16">
            {newReleases.length > 0 && (
              <MovieGrid movies={newReleases} title="New Releases This Week" endpoint="/api/movies/new-releases" initialLimit={6} />
            )}

            <PersonalizedRecommendations />

            <MovieGrid movies={trendingMovies} title="Trending Now" endpoint="/api/movies/trending" initialLimit={6} />
          </div>
        )}

        {activeMediaTab === 'music' && <MusicHub />}

        {activeMediaTab === 'books' && (
          <div className="max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12 md:py-16 space-y-12">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest mb-8 text-cultpop-white/60 border-l-4 border-cultpop-yellow pl-4">
                Screenplays & Cinema Literature
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: 'Making Movies',
                    author: 'Sidney Lumet',
                    category: 'Film Studies / Memoir',
                    description: 'An invaluable guide to the filmmaking process from one of the masters of cinema.'
                  },
                  {
                    title: 'Sculpting in Time',
                    author: 'Andrei Tarkovsky',
                    category: 'Film Philosophy',
                    description: 'Tarkovsky discusses his aesthetic theories and the poetic essence of cinema.'
                  },
                  {
                    title: 'In the Blink of an Eye',
                    author: 'Walter Murch',
                    category: 'Film Editing',
                    description: 'A legendary essay on film editing and narrative structure in cinema.'
                  }
                ].map((book, idx) => (
                  <div key={idx} className="bg-zinc-900/40 border border-white/5 rounded-xl p-4 flex flex-col justify-between hover:border-white/10 transition-colors">
                    <div>
                      <span className="text-[9px] font-black text-[#E8FF00] uppercase tracking-widest">{book.category}</span>
                      <h4 className="text-sm font-bold text-white mt-1">{book.title}</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">by {book.author}</p>
                      <p className="text-xs text-zinc-500 mt-3 leading-relaxed">{book.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[10px] font-black uppercase text-zinc-500">
                      <BookOpen size={12} /> Cinema Classic
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeMediaTab === 'games' && (
          <div className="max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12 md:py-16 space-y-12">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest mb-8 text-cultpop-white/60 border-l-4 border-cultpop-yellow pl-4">
                Cinematic Interactive Experiences
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: 'Death Stranding',
                    developer: 'Kojima Productions',
                    platform: 'PlayStation / PC',
                    description: 'A genre-defying masterpiece by Hideo Kojima focusing on connection in a post-apocalyptic world.'
                  },
                  {
                    title: 'Red Dead Redemption 2',
                    developer: 'Rockstar Games',
                    platform: 'Consoles / PC',
                    description: 'A deeply emotional, cinematic western epic detailing the fall of the Arthur Morgan gang.'
                  },
                  {
                    title: 'Alan Wake 2',
                    developer: 'Remedy Entertainment',
                    platform: 'Consoles / PC',
                    description: 'A psychological horror thriller blending narrative mystery with live-action filmmaking styles.'
                  }
                ].map((game, idx) => (
                  <div key={idx} className="bg-zinc-900/40 border border-white/5 rounded-xl p-4 flex flex-col justify-between hover:border-white/10 transition-colors">
                    <div>
                      <span className="text-[9px] font-black text-[#E8FF00] uppercase tracking-widest">{game.platform}</span>
                      <h4 className="text-sm font-bold text-white mt-1">{game.title}</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">Developed by {game.developer}</p>
                      <p className="text-xs text-zinc-500 mt-3 leading-relaxed">{game.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[10px] font-black uppercase text-zinc-500">
                      <Gamepad2 size={12} /> Playable Cinema
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
