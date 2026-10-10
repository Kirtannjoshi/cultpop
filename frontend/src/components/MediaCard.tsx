import { UnifiedMediaCard, SkeletonUnifiedMediaCard } from './UnifiedMediaCard';

interface Media {
  id: number | string;
  title: string;
  poster_path?: string;
  coverUrl?: string;
  artworkUrl?: string;
  vote_average?: number;
  rating?: number;
  release_date?: string;
  firstPublishYear?: string;
  isTv?: boolean;
  media_type?: string;
}

export function MediaCard({ movie }: { movie: Media }) {
  const isTv = movie.isTv || movie.media_type === 'tv';
  const type = isTv ? 'tv' : 'movie';
  const posterUrl = movie.poster_path || movie.coverUrl || movie.artworkUrl;
  const releaseYear = movie.release_date
    ? movie.release_date.split('-')[0]
    : movie.firstPublishYear || null;
  const rating = movie.vote_average || movie.rating || null;

  return (
    <UnifiedMediaCard
      item={{
        id: movie.id,
        title: movie.title,
        type,
        posterUrl,
        releaseYear,
        rating,
        isTv
      }}
    />
  );
}

export function SkeletonMediaCard() {
  return <SkeletonUnifiedMediaCard />;
}
