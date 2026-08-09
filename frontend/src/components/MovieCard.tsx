import Link from 'next/link';
import Image from 'next/image';

interface Media {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  isTv?: boolean;
  media_type?: string;
}

export function MovieCard({ movie }: { movie: Media }) {
  const imageUrl = movie.poster_path 
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` 
    : null;

  // Route to /tv/[id] for TV shows, /movie/[id] for films
  const href = movie.isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`;

  return (
    <Link href={href} className="group block relative aspect-[2/3] overflow-hidden bg-white/5 border border-white/10 hover:border-[#E8FF00] transition-colors duration-300">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={movie.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          priority={false}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-white/5">
          <span className="text-white/30 text-sm text-center px-2">{movie.title}</span>
        </div>
      )}
      
      {/* TV Badge */}
      {movie.isTv && (
        <div className="absolute top-2 left-2 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 bg-blue-500/80 text-white rounded-sm">
          TV
        </div>
      )}

      {/* Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
        <h3 className="text-white font-bold text-sm line-clamp-2">{movie.title}</h3>
        
        <div className="flex items-center justify-between mt-2 text-xs text-white/70">
          {movie.release_date && <span>{movie.release_date.split('-')[0]}</span>}
          {movie.vote_average ? (
            <span className="flex items-center text-[#E8FF00] font-semibold">
              <svg className="w-3 h-3 mr-1 fill-current" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              {movie.vote_average.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function SkeletonMovieCard() {
  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden bg-white/5 border border-white/10 rounded-sm animate-pulse">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }} />
    </div>
  );
}
