import { Metadata } from 'next';
import Link from 'next/link';
import { Shield, ArrowLeft, Terminal, Activity, Database, RefreshCw } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Control Center & Operations Vault — CultPop Admin',
  description: 'Server-side operations vault, sync triggers, API health diagnostics, and database management.',
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#080706] text-[#F4EFEA] flex flex-col">
      {/* Top Operations Header */}
      <header className="border-b border-white/5 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition"
              title="Return to Main Application"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#E5A93C]" />
              <span className="font-bold text-sm tracking-wide text-white">CultPop Operations</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Vault
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-neutral-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-neutral-300">Sync Engine Active</span>
            </div>
            <span className="hidden sm:inline text-neutral-600">|</span>
            <span className="hidden sm:inline">Vercel Production</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}

