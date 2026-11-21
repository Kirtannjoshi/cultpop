'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';

interface RatingProps {
  rating?: number | null; // User rating 0.5 to 5
  onRate?: (rating: number) => void;
  interactive?: boolean;
  externalScores?: {
    source: string;
    score: string | number;
  }[];
  size?: 'sm' | 'md' | 'lg';
}

export function Rating({
  rating = 0,
  onRate,
  interactive = false,
  externalScores = [],
  size = 'md',
}: RatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const starSizes = {
    sm: 14,
    md: 18,
    lg: 24,
  };

  const currentVal = hoverRating !== null ? hoverRating : (rating || 0);

  const handleMouseMove = (index: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHalf = e.clientX - rect.left < rect.width / 2;
    const calculated = isHalf ? index + 0.5 : index + 1;
    setHoverRating(calculated);
  };

  const handleClick = (index: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive || !onRate) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHalf = e.clientX - rect.left < rect.width / 2;
    const selected = isHalf ? index + 0.5 : index + 1;
    onRate(selected);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      {/* 5-Star Rating Scale with Half Stars */}
      <div
        className="flex items-center gap-1"
        onMouseLeave={() => interactive && setHoverRating(null)}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const fillAmount = Math.max(0, Math.min(1, currentVal - i));
          return (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onMouseMove={(e) => handleMouseMove(i, e)}
              onClick={(e) => handleClick(i, e)}
              className={`relative focus:outline-none transition-transform duration-100 ${
                interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'
              }`}
              aria-label={`Rate ${i + 1} stars`}
            >
              {/* Outline Star */}
              <Star
                size={starSizes[size]}
                className="text-[#26262A] stroke-[1.5]"
                fill="none"
              />
              {/* Filled Star overlay using clip-path */}
              {fillAmount > 0 && (
                <div
                  className="absolute top-0 left-0 overflow-hidden pointer-events-none"
                  style={{ width: `${fillAmount * 100}%` }}
                >
                  <Star
                    size={starSizes[size]}
                    className="text-[#FFB800] stroke-[1.5]"
                    fill="#FFB800"
                  />
                </div>
              )}
            </button>
          );
        })}
        {rating && rating > 0 ? (
          <span className="text-xs font-semibold text-[#F2F2F0] ml-1.5">
            {rating.toFixed(1)}
          </span>
        ) : null}
      </div>

      {/* External Scores Muted Label */}
      {externalScores.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-[#A1A1A6]">
          {rating && rating > 0 && <span className="hidden sm:inline">•</span>}
          {externalScores.map((sc, idx) => (
            <span key={idx} className="bg-[#141416] border border-[#26262A] px-2 py-0.5 rounded text-[11px] font-medium text-[#A1A1A6]">
              {sc.source} <span className="text-[#F2F2F0] font-semibold">{sc.score}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
