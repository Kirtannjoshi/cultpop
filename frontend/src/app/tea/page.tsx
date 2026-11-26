export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { GlobalFeed } from '@/components/GlobalFeed';

export const metadata: Metadata = {
  title: '🍵 Tea — Real-Time Cultural Discussions | CultPop',
  description: 'Join real-time cultural debates, discussions, hot takes, and entertainment logs on CultPop.',
};

export default function TeaPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full py-8 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Tea Header Banner */}
        <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="text-3xl sm:text-4xl select-none" role="img" aria-label="tea">
              🍵
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-medium text-[var(--text-primary)] font-display flex items-center gap-2">
                Spill the tea
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                The community cultural feed. Raw hot takes, watchlist debates, and entertainment logs.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-block px-3 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/20">
            Live
          </span>
        </div>

        <GlobalFeed />
      </div>
    </div>
  );
}

