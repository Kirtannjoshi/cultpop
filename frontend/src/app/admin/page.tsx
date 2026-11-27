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
  Lock,
  Unlock,
  Key,
  Users,
  Search,
  Ban,
  Trash2,
  UserCog,
  FileWarning,
  Settings,
  Layers,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { FEATURES } from '@/config/features';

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
  apiHealth: Array<{
    name: string;
    category: string;
    status: 'operational' | 'degraded' | 'offline';
    latencyMs: number;
    lastChecked: string;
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

interface AdminUserRecord {
  _id: string;
  username: string;
  email: string;
  role: 'user' | 'admin';
  isBanned: boolean;
  createdAt: string | null;
  lastActiveAt: string | null;
  followersCount: number;
  followingCount: number;
}

interface AdminActivityRecord {
  id: string;
  type: 'diary' | 'review';
  title: string;
  rating: number | null;
  userId: string;
  timestamp: string;
}

interface AdminReportRecord {
  _id: string;
  reporterUsername: string;
  targetType: string;
  targetId: string;
  reason: string;
  details?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

type AdminSection = 'overview' | 'users' | 'activity' | 'reports' | 'content' | 'settings';

export default function AdminPage() {
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [passkeyInput, setPasskeyInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [userSummary, setUserSummary] = useState({
    totalUsers: 0,
    activeUsers: 0,
    newRegistrations: 0,
    suspendedUsers: 0,
  });
  const [recentActivity, setRecentActivity] = useState<AdminActivityRecord[]>([]);
  const [reports, setReports] = useState<AdminReportRecord[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});

  const loadSystemStatus = useCallback(async (showToast = false) => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (showToast) toast.success('Dashboard refreshed');
      }
    } catch (err) {
      console.warn('Admin status error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsersAndActivity = useCallback(async (query = '') => {
    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        if (data.summary) setUserSummary(data.summary);
        setRecentActivity(data.recentActivity || []);
      }
    } catch (err) {
      console.warn('Admin users fetch error:', err);
    }
  }, []);

  const loadReports = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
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
    loadUsersAndActivity();
    loadReports();
  }, [loadSystemStatus, loadUsersAndActivity, loadReports]);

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
      toast.success('Admin access granted');
      setUnlockError('');
    } else {
      setUnlockError('Invalid administrator passkey.');
      toast.error('Access denied');
    }
  };

  const handleUserAction = async (userId: string, action: 'toggleRole' | 'toggleBan') => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action }),
      });
      if (res.ok) {
        toast.success(action === 'toggleRole' ? 'User role updated' : 'Account status updated');
        loadUsersAndActivity(userSearch);
      } else {
        const d = await res.json();
        toast.error(d.error || 'Action failed');
      }
    } catch {
      toast.error('Request failed');
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!confirm(`Permanently delete @${username} and their data?`)) return;
    try {
      const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success(`Deleted @${username}`);
        loadUsersAndActivity(userSearch);
        loadSystemStatus();
      } else {
        toast.error('Failed to delete user');
      }
    } catch {
      toast.error('Delete request failed');
    }
  };

  const handleReportStatus = async (reportId: string, nextStatus: 'resolved' | 'dismissed' | 'open') => {
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, status: nextStatus }),
      });
      if (res.ok) {
        toast.success(`Report marked ${nextStatus}`);
        loadReports();
      }
    } catch {
      toast.error('Failed to update report');
    }
  };

  const triggerSync = async (mediaType: 'music' | 'games' | 'books' | 'all') => {
    setSyncing((prev) => ({ ...prev, [mediaType]: true }));
    const toastId = toast.loading(`Syncing ${mediaType}...`);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaType }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`${mediaType} synced (${data.itemCount} records)`, { id: toastId });
        loadSystemStatus();
      } else {
        toast.error(data.error || 'Sync failed', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Sync error', { id: toastId });
    } finally {
      setSyncing((prev) => ({ ...prev, [mediaType]: false }));
    }
  };

  if (!vaultUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[var(--background)]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center mx-auto text-[var(--accent)]">
            <Lock size={24} strokeWidth={1.5} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-medium font-display text-[var(--text-primary)]">Admin console</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your administrator passkey or sign in with an admin account to manage users and platform settings.
            </p>
          </div>
          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                value={passkeyInput}
                onChange={(e) => setPasskeyInput(e.target.value)}
                placeholder="Administrator passkey"
                className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                autoFocus
              />
              <Key className="w-4 h-4 text-[var(--text-muted)] absolute right-4 top-3.5" />
            </div>
            {unlockError && <p className="text-xs text-[var(--error)]">{unlockError}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-2"
            >
              <Unlock size={16} />
              <span>Unlock console</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const sections: { id: AdminSection; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'users', label: `All Users (${userSummary.totalUsers || status?.database?.counts?.users || 0})`, icon: Users },
    { id: 'activity', label: 'User Activity', icon: RotateCw },
    { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})`, icon: FileWarning },
    { id: 'content', label: 'Content Management', icon: Layers },
    { id: 'settings', label: 'Platform Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)] mb-1">
              <Shield size={14} strokeWidth={1.5} />
              <span>CultPop Admin</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium font-display text-[var(--text-primary)]">
              Platform administration
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                loadSystemStatus(true);
                loadUsersAndActivity(userSearch);
                loadReports();
              }}
              className="h-9 px-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setVaultUnlocked(false);
                sessionStorage.removeItem('cultpop_vault_unlocked');
              }}
              className="h-9 px-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock size={14} />
              <span>Lock</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={14} strokeWidth={1.5} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. OVERVIEW */}
        {activeSection === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total users', value: userSummary.totalUsers || status?.database?.counts?.users || 0 },
                { label: 'Active (7d)', value: userSummary.activeUsers },
                { label: 'New (7d)', value: userSummary.newRegistrations },
                { label: 'Diary logs', value: status?.database?.counts?.diary || 0 },
                { label: 'Watchlists', value: status?.database?.counts?.watchlist || 0 },
                { label: 'Reviews', value: status?.database?.counts?.reviews || 0 },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-1"
                >
                  <p className="text-xs text-[var(--text-secondary)]">{kpi.label}</p>
                  <p className="text-2xl font-medium font-display tabular-nums text-[var(--text-primary)]">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {status?.apiHealth && (
              <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3">
                <h2 className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <Database size={16} className="text-[var(--accent)]" />
                  <span>Database & external API health</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {status.apiHealth.map((api) => (
                    <div
                      key={api.name}
                      className="p-3 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-medium text-[var(--text-primary)]">{api.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">{api.latencyMs}ms</p>
                      </div>
                      {api.status === 'operational' ? (
                        <CheckCircle2 size={16} className="text-emerald-500" />
                      ) : api.status === 'degraded' ? (
                        <AlertTriangle size={16} className="text-amber-500" />
                      ) : (
                        <XCircle size={16} className="text-[var(--error)]" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. ALL USERS */}
        {activeSection === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    loadUsersAndActivity(e.target.value);
                  }}
                  placeholder="Search by username or email..."
                  className="w-full bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                />
              </div>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                Showing {users.length} of {userSummary.totalUsers} registered users · {userSummary.suspendedUsers} suspended
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="py-3 px-4 font-medium">User</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Social</th>
                    <th className="py-3 px-4 font-medium">Registered</th>
                    <th className="py-3 px-4 font-medium">Last active</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[var(--text-muted)]">
                        No matching users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id} className="hover:bg-[var(--surface-elevated)]/50">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[var(--text-primary)]">@{u.username}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{u.email}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              u.role === 'admin'
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              u.isBanned
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {u.isBanned ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[var(--text-secondary)] tabular-nums">
                          {u.followersCount} followers · {u.followingCount} following
                        </td>
                        <td className="py-3 px-4 text-[var(--text-secondary)] tabular-nums">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3 px-4 text-[var(--text-secondary)] tabular-nums">
                          {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleUserAction(u._id, 'toggleRole')}
                            title="Toggle role"
                            className="p-1.5 rounded-md bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <UserCog size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUserAction(u._id, 'toggleBan')}
                            title={u.isBanned ? 'Restore account' : 'Suspend account'}
                            className="p-1.5 rounded-md bg-[var(--background)] border border-[var(--border-subtle)] text-amber-400 hover:border-amber-400 cursor-pointer"
                          >
                            <Ban size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u._id, u.username)}
                            title="Delete user"
                            className="p-1.5 rounded-md bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--error)] hover:border-[var(--error)] cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. USER ACTIVITY */}
        {activeSection === 'activity' && (
          <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">Recent user activity</h2>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No recent diary or review activity found.</p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentActivity.map((act) => (
                  <div key={act.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] mr-2">
                        {act.type}
                      </span>
                      <span className="font-medium text-[var(--text-primary)]">{act.title}</span>
                      {act.rating ? <span className="ml-2 text-[var(--rating)]">★ {act.rating}</span> : null}
                    </div>
                    <span className="text-[var(--text-muted)] tabular-nums">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. REPORTS */}
        {activeSection === 'reports' && (
          <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">Moderation reports</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No reports submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep._id}
                    className="p-4 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="font-medium text-[var(--text-primary)]">
                        {rep.targetType} · {rep.targetId} — <span className="text-[var(--accent)]">{rep.reason}</span>
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        Reported by @{rep.reporterUsername} · Status: {rep.status}
                      </p>
                      {rep.details && <p className="text-[var(--text-muted)]">{rep.details}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReportStatus(rep._id, 'resolved')}
                        className="px-3 py-1.5 rounded-md bg-emerald-500/15 text-emerald-400 text-xs font-medium cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReportStatus(rep._id, 'dismissed')}
                        className="px-3 py-1.5 rounded-md bg-[var(--surface-elevated)] text-[var(--text-secondary)] text-xs font-medium cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. CONTENT MANAGEMENT & TEST LINKS */}
        {activeSection === 'content' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-4">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Catalog synchronization</h2>
              <div className="grid grid-cols-2 gap-3">
                {(['music', 'games', 'books', 'all'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={syncing[type]}
                    onClick={() => triggerSync(type)}
                    className="p-3 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between cursor-pointer disabled:opacity-50"
                  >
                    <span>Sync {type}</span>
                    <RotateCw size={14} className={syncing[type] ? 'animate-spin' : ''} />
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-4">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Quick route test links</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { label: 'Homepage', href: '/' },
                  { label: 'Sample Movie', href: '/movie/693134' },
                  { label: 'Sample Person', href: '/person/1373737' },
                  { label: 'Library', href: '/library' },
                  { label: 'Tea Feed', href: '/tea' },
                  { label: 'Inbox', href: '/inbox' },
                  { label: 'Music Hub', href: '/music' },
                  { label: 'Profile', href: '/profile' },
                  { label: 'Settings', href: '/settings' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center justify-between text-[var(--text-primary)]"
                  >
                    <span>{link.label}</span>
                    <ExternalLink size={12} className="text-[var(--text-muted)]" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. PLATFORM SETTINGS */}
        {activeSection === 'settings' && (
          <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-4">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">Platform & domain configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] space-y-1.5">
                <p className="font-medium text-[var(--text-primary)]">Primary domain</p>
                <p className="text-[var(--accent)] font-mono">https://cultpop.me</p>
                <p className="text-[var(--text-muted)]">
                  Vercel host redirect enabled from cultpop.vercel.app → cultpop.me.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] space-y-1.5">
                <p className="font-medium text-[var(--text-primary)]">Enabled categories</p>
                <p className="text-[var(--text-secondary)]">
                  Movies: {String(FEATURES.categories.movies)} · Music: {String(FEATURES.categories.music)} · Books: {String(FEATURES.categories.books)} · Games: {String(FEATURES.categories.games)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
