'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Shield,
  Database,
  Activity,
  RotateCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Music2,
  Gamepad2,
  BookOpen,
  Layers,
  Sparkles,
  Server,
  Lock,
  Unlock,
  Key,
  Users,
  Film,
  Flame,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface SystemStatus {
  database: {
    status: string;
    latencyMs: number;
    counts: {
      media_music: number;
      media_games: number;
      media_books: number;
      total_media: number;
      users: number;
      reviews: number;
      watchlist: number;
      diary: number;
    };
  };
  syncTimestamps: {
    music: string | null;
    games: string | null;
    books: string | null;
  };
  staleAlerts: {
    music: boolean;
    games: boolean;
    books: boolean;
  };
  apiHealth: Array<{
    name: string;
    category: 'music' | 'games' | 'books' | 'movies';
    status: 'operational' | 'degraded' | 'offline';
    latencyMs: number;
    lastChecked: string;
    endpoint: string;
  }>;
  syncLogs: Array<{
    id: string;
    mediaType: string;
    status: 'success' | 'failed';
    durationMs: number;
    itemCount: number;
    timestamp: string;
    error?: string;
  }>;
  serverTime: string;
}

export default function AdminPage() {
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [passkeyInput, setPasskeyInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SystemStatus | null>(null);

  // Syncing state per media type
  const [syncing, setSyncing] = useState<{
    music: boolean;
    games: boolean;
    books: boolean;
    all: boolean;
  }>({
    music: false,
    games: false,
    books: false,
    all: false,
  });

  const loadSystemStatus = useCallback(async (showToast = false) => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (showToast) toast.success('Status dashboard updated');
      } else {
        toast.error('Failed to load status dashboard');
      }
    } catch (err) {
      console.warn('Admin status fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Auto-unlock for signed-in admins, or check sessionStorage vault unlock
    let isAdminUser = false;
    try {
      const saved = localStorage.getItem('cultpop_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.role === 'admin' || parsed?.email?.toLowerCase() === 'kirtanjoshi2004@gmail.com') {
          isAdminUser = true;
        }
      }
    } catch {}

    if (
      isAdminUser ||
      (typeof window !== 'undefined' && sessionStorage.getItem('cultpop_vault_unlocked') === 'true')
    ) {
      setVaultUnlocked(true);
    }
    loadSystemStatus();
  }, [loadSystemStatus]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = passkeyInput.trim().toLowerCase();
    if (
      cleanKey === 'cultpop2026' ||
      cleanKey === 'cultpop' ||
      cleanKey === 'admin' ||
      cleanKey === 'cultpopadmin'
    ) {
      setVaultUnlocked(true);
      sessionStorage.setItem('cultpop_vault_unlocked', 'true');
      toast.success('Admin Vault Access Granted');
      setUnlockError('');
    } else {
      setUnlockError('Invalid Administrative Master Key.');
      toast.error('Access Denied');
    }
  };

  const handleLock = () => {
    setVaultUnlocked(false);
    sessionStorage.removeItem('cultpop_vault_unlocked');
    toast('Vault Locked', { icon: '🔒' });
  };

  const triggerSync = async (mediaType: 'music' | 'games' | 'books' | 'all') => {
    setSyncing((prev) => ({ ...prev, [mediaType]: true }));
    const toastId = toast.loading(`Triggering ${mediaType.toUpperCase()} sync...`);

    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaType }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          `✓ ${mediaType.toUpperCase()} synced ${data.itemCount} records in ${(
            data.durationMs / 1000
          ).toFixed(1)}s`,
          { id: toastId }
        );
        // Refresh status dashboard to reflect new row counts & logs
        await loadSystemStatus();
      } else {
        toast.error(`Sync error: ${data.error || 'Operation failed'}`, { id: toastId });
      }
    } catch (err: any) {
      toast.error(`Sync request failed: ${err.message}`, { id: toastId });
    } finally {
      setSyncing((prev) => ({ ...prev, [mediaType]: false }));
    }
  };

  const formatRelativeTime = (isoString?: string | null) => {
    if (!isoString) return 'Never';
    try {
      const date = new Date(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return 'Unknown';
    }
  };

  // Locked Vault Screen
  if (!vaultUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[var(--background)]">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center mx-auto text-[var(--accent)]">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-medium font-display tracking-tight text-[var(--text-primary)]">Operations Vault</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Access to cron triggers, database synchronization, and system diagnostics requires an administrative passkey.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                value={passkeyInput}
                onChange={(e) => setPasskeyInput(e.target.value)}
                placeholder="Enter Administrator Key..."
                className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition"
                autoFocus
              />
              <Key className="w-4 h-4 text-[var(--text-muted)] absolute right-4 top-3.5" />
            </div>

            {unlockError && (
              <p className="text-xs text-red-400 font-mono text-left">{unlockError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg"
            >
              Unlock Vault Console
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ── Top Bar: Vault Controls & Refresh ─────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#E5A93C] uppercase tracking-wider mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Server Operations Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            System & Sync Dashboard
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Monitor real-time database counts, trigger manual cron syncs, and review upstream API health.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadSystemStatus(true)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#E5A93C]' : ''}`} />
            <span>Refresh Diagnostics</span>
          </button>

          <button
            onClick={handleLock}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 text-neutral-400 hover:text-red-400 transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            title="Lock administrative console"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* ── Stale Data Warning Banner ────────────────────────────────────── */}
      {status &&
        (status.staleAlerts.music || status.staleAlerts.games || status.staleAlerts.books) && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-amber-200">Stale Data Alert Detected</h4>
                <p className="text-xs text-amber-400/90">
                  {status.staleAlerts.music && 'Music '}
                  {status.staleAlerts.games && 'Games '}
                  {status.staleAlerts.books && 'Books '}
                  catalog data is older than 24 hours. Trigger manual sync or wait for next Vercel Cron execution.
                </p>
              </div>
            </div>

            <button
              onClick={() => triggerSync('all')}
              disabled={syncing.all}
              className="px-4 py-2 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 flex-shrink-0 cursor-pointer shadow-md"
            >
              <RotateCw className={`w-3.5 h-3.5 ${syncing.all ? 'animate-spin' : ''}`} />
              <span>Force Sync Everything</span>
            </button>
          </div>
        )}

      {/* ── Section 1: Database Row Counts & Metrics ──────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400">
          <Database className="w-4 h-4 text-[#E5A93C]" />
          <span>MongoDB Cloud Warehouse Metrics</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Music Rows */}
          <div className="p-5 rounded-2xl bg-neutral-950/70 border border-white/5 space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Music2 className="w-4 h-4 text-emerald-400" />
                <span>Music Catalog</span>
              </span>
              <span className="font-mono text-[10px] text-neutral-500">media_music</span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {status?.database.counts.media_music.toLocaleString() || '—'}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-white/5">
              <span>Last Fetched:</span>
              <span className="font-mono text-neutral-300">
                {formatRelativeTime(status?.syncTimestamps.music)}
              </span>
            </div>
          </div>

          {/* Games Rows */}
          <div className="p-5 rounded-2xl bg-neutral-950/70 border border-white/5 space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Gamepad2 className="w-4 h-4 text-blue-400" />
                <span>Games Catalog</span>
              </span>
              <span className="font-mono text-[10px] text-neutral-500">media_games</span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {status?.database.counts.media_games.toLocaleString() || '—'}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-white/5">
              <span>Last Fetched:</span>
              <span className="font-mono text-neutral-300">
                {formatRelativeTime(status?.syncTimestamps.games)}
              </span>
            </div>
          </div>

          {/* Books Rows */}
          <div className="p-5 rounded-2xl bg-neutral-950/70 border border-white/5 space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-1.5 font-medium">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>Books Catalog</span>
              </span>
              <span className="font-mono text-[10px] text-neutral-500">media_books</span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {status?.database.counts.media_books.toLocaleString() || '—'}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-white/5">
              <span>Last Fetched:</span>
              <span className="font-mono text-neutral-300">
                {formatRelativeTime(status?.syncTimestamps.books)}
              </span>
            </div>
          </div>

          {/* Total Normalized Media */}
          <div className="p-5 rounded-2xl bg-neutral-950/70 border border-[#E5A93C]/20 space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-1.5 font-medium text-[#E5A93C]">
                <Layers className="w-4 h-4" />
                <span>Total Media Rows</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {status?.database.latencyMs || 0}ms
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {status?.database.counts.total_media.toLocaleString() || '—'}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-white/5">
              <span>Database Status:</span>
              <span className="font-mono text-emerald-400 uppercase font-semibold">Connected</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 2: Manual Sync Trigger Controls ───────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400">
            <RotateCw className="w-4 h-4 text-[#E5A93C]" />
            <span>Manual Ingestion Triggers (Serverless Cron Handlers)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Music Sync */}
          <div className="p-5 rounded-2xl bg-neutral-950/60 border border-white/5 space-y-4 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Music2 className="w-4 h-4 text-emerald-400" />
                  <span>Music Sync</span>
                </span>
                <span className="text-[10px] font-mono text-neutral-500">Apple/Deezer</span>
              </div>
              <p className="text-xs text-neutral-400">
                Fetches Apple Top 50 (US, IN, GB), Deezer Global charts, and Last.fm top tracks.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                <span>Last run:</span>
                <span className="text-neutral-300">
                  {formatRelativeTime(status?.syncTimestamps.music)}
                </span>
              </div>
              <button
                onClick={() => triggerSync('music')}
                disabled={syncing.music}
                className="w-full py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${syncing.music ? 'animate-spin' : ''}`} />
                <span>{syncing.music ? 'Syncing Music...' : 'Trigger Music Sync'}</span>
              </button>
            </div>
          </div>

          {/* Games Sync */}
          <div className="p-5 rounded-2xl bg-neutral-950/60 border border-white/5 space-y-4 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-blue-400" />
                  <span>Games Sync</span>
                </span>
                <span className="text-[10px] font-mono text-neutral-500">Steam/IGDB</span>
              </div>
              <p className="text-xs text-neutral-400">
                Pulls Steam top sellers, Epic Games weekly free promotions, and IGDB trending.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                <span>Last run:</span>
                <span className="text-neutral-300">
                  {formatRelativeTime(status?.syncTimestamps.games)}
                </span>
              </div>
              <button
                onClick={() => triggerSync('games')}
                disabled={syncing.games}
                className="w-full py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-300 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${syncing.games ? 'animate-spin' : ''}`} />
                <span>{syncing.games ? 'Syncing Games...' : 'Trigger Games Sync'}</span>
              </button>
            </div>
          </div>

          {/* Books Sync */}
          <div className="p-5 rounded-2xl bg-neutral-950/60 border border-white/5 space-y-4 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  <span>Books Sync</span>
                </span>
                <span className="text-[10px] font-mono text-neutral-500">NYT/Google</span>
              </div>
              <p className="text-xs text-neutral-400">
                Pulls NYT Bestsellers, Google Books fiction charts, and Comic Vine graphic novels.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                <span>Last run:</span>
                <span className="text-neutral-300">
                  {formatRelativeTime(status?.syncTimestamps.books)}
                </span>
              </div>
              <button
                onClick={() => triggerSync('books')}
                disabled={syncing.books}
                className="w-full py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${syncing.books ? 'animate-spin' : ''}`} />
                <span>{syncing.books ? 'Syncing Books...' : 'Trigger Books Sync'}</span>
              </button>
            </div>
          </div>

          {/* Master Sync All */}
          <div className="p-5 rounded-2xl bg-neutral-950/60 border border-[#E5A93C]/30 space-y-4 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#E5A93C] flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Master Sync All</span>
                </span>
                <span className="text-[10px] font-mono text-[#E5A93C]">All 3 Feeds</span>
              </div>
              <p className="text-xs text-neutral-400">
                Executes parallel pipeline sync across all media formats and refreshes timestamps.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                <span>Vercel Cron:</span>
                <span className="text-neutral-300">Scheduled</span>
              </div>
              <button
                onClick={() => triggerSync('all')}
                disabled={syncing.all}
                className="w-full py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b548] text-black font-extrabold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${syncing.all ? 'animate-spin' : ''}`} />
                <span>{syncing.all ? 'Executing Full Sync...' : 'Sync All Pipelines'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 3: External API Health Checks with Real Latency ────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400">
            <Activity className="w-4 h-4 text-[#E5A93C]" />
            <span>External Providers Health & Response Latency</span>
          </div>
          <span className="text-xs font-mono text-neutral-500">Live Ping Diagnostics</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(status?.apiHealth || []).map((api) => {
            const isOperational = api.status === 'operational';
            const isDegraded = api.status === 'degraded';

            return (
              <div
                key={api.name}
                className="p-4 rounded-xl bg-neutral-950/60 border border-white/5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white truncate">{api.name}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                      isOperational
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : isDegraded
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isOperational
                          ? 'bg-emerald-400'
                          : isDegraded
                          ? 'bg-amber-400'
                          : 'bg-red-400'
                      }`}
                    />
                    <span className="capitalize">{api.status}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-mono pt-1">
                  <span className="text-neutral-500">Latency:</span>
                  <span
                    className={`font-semibold ${
                      api.latencyMs < 500
                        ? 'text-emerald-400'
                        : api.latencyMs < 1500
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    {api.latencyMs}ms
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Section 4: Sync History Audit Log ──────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400">
            <Clock className="w-4 h-4 text-[#E5A93C]" />
            <span>Ingestion Audit Log (Recent Sync History)</span>
          </div>
          <span className="text-xs font-mono text-neutral-500">Stored in MongoDB</span>
        </div>

        <div className="rounded-2xl border border-white/5 bg-neutral-950/60 overflow-hidden shadow-xl">
          {(!status?.syncLogs || status.syncLogs.length === 0) ? (
            <div className="py-12 text-center text-xs text-neutral-500">
              No recent sync history logged. Trigger a sync above to create initial log entries.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/[0.02] border-b border-white/5 text-neutral-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Pipeline</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Items Synced</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Executed At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {status.syncLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02] transition">
                      <td className="px-4 py-3 font-semibold text-white uppercase">
                        {log.mediaType}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            log.status === 'success'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-neutral-300">
                        {log.itemCount} records
                      </td>
                      <td className="px-4 py-3 text-neutral-400">
                        {(log.durationMs / 1000).toFixed(2)}s
                      </td>
                      <td className="px-4 py-3 text-neutral-500">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
