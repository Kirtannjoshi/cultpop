import { MovieCard } from './MovieCard';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

export function MovieGrid({ movies, title }: { movies: Movie[], title?: string }) {
  return (
    <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8">
      {title && (
        <h2 className="text-xl font-bold mb-6 text-cultpop-white/90 border-l-4 border-cultpop-yellow pl-3">
          {title}
        </h2>
      )}
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
    </div>
  );
}
