'use client';

import { useState } from 'react';
import { Sparkles, Flame } from 'lucide-react';
import { GlobalFeed } from './GlobalFeed';

interface HomeClientLayoutProps {
  discoverContent: React.ReactNode;
}

export function HomeClientLayout({ discoverContent }: HomeClientLayoutProps) {
  const [activeTab, setActiveTab] = useState<'discover' | 'feed'>('discover');

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-zinc-950">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 flex-shrink-0 bg-zinc-950 border-b border-white/5 md:border-b-0 md:bg-zinc-900/20">
        <div className="sticky top-14 md:top-16 p-3 md:p-6 z-30 bg-zinc-950/80 backdrop-blur-md">
          <div className="space-y-2.5">
            <h2 className="hidden md:block text-[10px] font-black text-gray-500 uppercase tracking-widest pl-3">Home</h2>
            <nav className="flex flex-row md:flex-col gap-2.5 overflow-x-auto md:overflow-visible scrollbar-hide py-1">
              <button
                onClick={() => setActiveTab('discover')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all font-black text-[10px] uppercase tracking-widest whitespace-nowrap border outline-none cursor-pointer ${
                  activeTab === 'discover'
                    ? 'text-black bg-[#E8FF00] border-[#E8FF00] shadow-[0_0_12px_rgba(232,255,0,0.3)]'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/40 border-white/5 hover:border-white/10'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Discover
              </button>
              
              <button
                onClick={() => setActiveTab('feed')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all font-black text-[10px] uppercase tracking-widest whitespace-nowrap border outline-none cursor-pointer ${
                  activeTab === 'feed'
                    ? 'text-black bg-[#E8FF00] border-[#E8FF00] shadow-[0_0_12px_rgba(232,255,0,0.3)]'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/40 border-white/5 hover:border-white/10'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Your Feed
              </button>
            </nav>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow min-w-0">
        <div className="animate-fadeIn">
          {activeTab === 'discover' ? (
            discoverContent
          ) : (
            <div className="p-6 md:p-12 lg:p-20">
              <GlobalFeed />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
