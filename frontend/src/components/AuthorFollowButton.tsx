'use client';

import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';

interface AuthorFollowButtonProps {
  authorName: string;
  avatar: string | null;
}

export function AuthorFollowButton({ authorName, avatar }: AuthorFollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    try {
      const saved: string[] = JSON.parse(localStorage.getItem('followed_creators') || '[]');
      setIsFollowing(saved.includes(authorName));
    } catch {
      setIsFollowing(false);
    }
  }, [authorName]);

  const toggleFollow = () => {
    try {
      const saved: string[] = JSON.parse(localStorage.getItem('followed_creators') || '[]');
      const savedCards: any[] = JSON.parse(localStorage.getItem('followed_creators_data') || '[]');

      let updated: string[];
      let updatedCards: any[];

      if (saved.includes(authorName)) {
        updated = saved.filter((item) => item !== authorName);
        updatedCards = savedCards.filter((item) => item.id !== authorName && item.name !== authorName);
        toast.success(`Removed ${authorName} from starred creators`);
        setIsFollowing(false);
      } else {
        updated = [...saved, authorName];
        updatedCards = [
          ...savedCards.filter((item) => item.id !== authorName && item.name !== authorName),
          {
            id: authorName,
            name: authorName,
            avatar: avatar || undefined,
            type: 'author',
            role: 'Author',
          },
        ];
        toast.success(`Starred author ${authorName}!`);
        setIsFollowing(true);
      }

      localStorage.setItem('followed_creators', JSON.stringify(updated));
      localStorage.setItem('followed_creators_data', JSON.stringify(updatedCards));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('cultpop_tracking_update'));
    } catch {
      toast.error('Could not update starred creators');
    }
  };

  return (
    <button
      onClick={toggleFollow}
      className={`group inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
        isFollowing
          ? 'bg-amber-400/10 border-amber-400/30 text-amber-400 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400'
          : 'bg-[#181512] border-[#3A332B] text-[#8C857A] hover:border-amber-400/40 hover:text-amber-400'
      }`}
      title={isFollowing ? 'Unstar author' : 'Star author'}
    >
      <Star
        size={14}
        className={isFollowing ? 'fill-amber-400 text-amber-400 group-hover:fill-red-400 group-hover:text-red-400' : ''}
      />
      <span>{isFollowing ? 'Starred Author' : 'Star Author'}</span>
    </button>
  );
}

