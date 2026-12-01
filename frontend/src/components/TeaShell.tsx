'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layers, Hash } from 'lucide-react';
import { GlobalFeed } from '@/components/GlobalFeed';
import { LinesView } from '@/components/LinesView';

type TeaTab = 'artifacts' | 'lines';

interface TeaShellProps {
  initialTab?: TeaTab;
}

export function TeaShell({ initialTab = 'artifacts' }: TeaShellProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paramTab = searchParams?.get('tab') as TeaTab | null;

  const [activeTab, setActiveTab] = useState<TeaTab>(
    paramTab === 'lines' || paramTab === 'artifacts' ? paramTab : initialTab
  );

  useEffect(() => {
    if (paramTab === 'lines' || paramTab === 'artifacts') {
      setActiveTab(paramTab);
    }
  }, [paramTab]);

  const switchTab = (tab: TeaTab) => {
    setActiveTab(tab);
    router.replace(tab === 'lines' ? '/tea?tab=lines' : '/tea?tab=artifacts', {
      scroll: false,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full pb-24 md:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Apple / Threads-style Segmented Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl sm:text-3xl font-medium font-display tracking-[-0.02em] text-[var(--text-primary)]">
              Tea
            </h1>
            <span className="text-xs text-[var(--text-muted)] hidden sm:inline">
              {activeTab === 'artifacts' ? 'Cultural feed & reviews' : 'Community threads'}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] w-fit">
            <button
              type="button"
              onClick={() => switchTab('artifacts')}
              className={`px-3.5 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'artifacts'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers
                size={15}
                strokeWidth={1.5}
                className={activeTab === 'artifacts' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
              />
              <span>Artifacts</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('lines')}
              className={`px-3.5 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'lines'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Hash
                size={15}
                strokeWidth={1.5}
                className={activeTab === 'lines' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
              />
              <span>Lines</span>
            </button>
          </div>
        </div>

        {activeTab === 'artifacts' ? <GlobalFeed /> : <LinesView />}
      </div>
    </div>
  );
}

