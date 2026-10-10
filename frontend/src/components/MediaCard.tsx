import { MediaItem } from '@/types/media';
import { UnifiedMediaCard, SkeletonUnifiedMediaCard } from './UnifiedMediaCard';

export interface MediaCardProps {
  item?: MediaItem;
  movie?: any;
  size?: 'sm' | 'md' | 'lg';
}

export function MediaCard({ item, movie, size }: MediaCardProps) {
  const mediaItem: MediaItem = item || {
    id: String(movie?.id || ''),
    type: movie?.isTv || movie?.media_type === 'tv' ? 'tv' : (movie?.type || 'movie'),
    title: movie?.title || movie?.name || 'Untitled',
    year: movie?.release_date ? movie.release_date.split('-')[0] : (movie?.year || movie?.firstPublishYear),
    coverUrl: movie?.poster_path ? (movie.poster_path.startsWith('http') ? movie.poster_path : `https://image.tmdb.org/t/p/w500${movie.poster_path}`) : (movie?.coverUrl || movie?.artworkUrl),
    creators: movie?.creators || (movie?.author ? [movie.author] : []),
    externalRating: (movie?.vote_average || movie?.rating) ? { source: 'External', value: movie.vote_average || movie.rating } : undefined,
  };

  return <UnifiedMediaCard item={mediaItem} size={size} />;
}

export function SkeletonMediaCard() {
  return <SkeletonUnifiedMediaCard />;
}
