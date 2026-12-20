'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useSession, signIn, signOut } from 'next-auth/react';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Database,
  Globe,
  Link2,
  Lock,
  LogOut,
  Palette,
  Shield,
  User,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useTheme,
  ACCENT_PRESETS,
  normalizeHexColor,
  getAccessibleForeground,
  Theme,
  PosterSize,
} from '@/components/ThemeProvider';
import {
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PRIVACY,
  describeDmPolicy,
  describeVisibility,
  type DmPolicy,
  type NotificationSettings,
  type PrivacySettings,
  type Visibility,
} from '@/lib/privacy';

type SettingsSectionId =
  | 'account'
  | 'profile'
  | 'appearance'
  | 'privacy'
  | 'notifications'
  | 'connected'
  | 'data';

const SECTIONS: Array<{
  id: SettingsSectionId;
  label: string;
  description: string;
  Icon: typeof User;
}> = [
  { id: 'account', label: 'Account', description: 'Region, email & sign out', Icon: Shield },
  { id: 'profile', label: 'Profile', description: 'Display name & bio', Icon: User },
  { id: 'appearance', label: 'Appearance', description: 'Theme, accent & poster size', Icon: Palette },
  { id: 'privacy', label: 'Privacy', description: 'Visibility & direct messages', Icon: Lock },
  { id: 'notifications', label: 'Notifications', description: 'Alerts, invites & requests', Icon: Bell },
  { id: 'connected', label: 'Connected Apps', description: 'Google, Spotify, Letterboxd & more', Icon: Link2 },
  { id: 'data', label: 'Data', description: 'Imports & legal policies', Icon: Database },
];

const THEME_OPTIONS: Array<{
  id: Theme;
  label: string;
  swatchBg: string;
  checkColor: string;
}> = [
  { id: 'dark', label: 'Warm Dark', swatchBg: 'linear-gradient(135deg, #161513 0%, #262421 100%)', checkColor: '#efe9de' },
  { id: 'light', label: 'Warm Light', swatchBg: 'linear-gradient(135deg, #f7f4ee 0%, #e5dfd3 100%)', checkColor: '#1f1b16' },
  { id: 'detroit', label: 'Midnight Ink', swatchBg: 'linear-gradient(135deg, #0b0d14 0%, #1c2742 100%)', checkColor: '#eef0f5' },
  { id: 'forest', label: 'Emerald Noir', swatchBg: 'linear-gradient(135deg, #0d1411 0%, #193629 100%)', checkColor: '#e6efe9' },
  { id: 'bordeaux', label: 'Crimson Velvet', swatchBg: 'linear-gradient(135deg, #160e11 0%, #3d1623 100%)', checkColor: '#f5ebed' },
  { id: 'dusk', label: 'Twilight Dusk', swatchBg: 'linear-gradient(135deg, #14111a 0%, #2c2042 100%)', checkColor: '#f2ecf8' },
  { id: 'system', label: 'System', swatchBg: 'linear-gradient(135deg, #161513 50%, #f7f4ee 50%)', checkColor: '#FF4B2B' },
];

const POSTER_SIZE_OPTIONS: Array<{ id: PosterSize; label: string; short: string }> = [
  { id: 'sm', label: 'Small', short: 'S' },
  { id: 'md', label: 'Medium', short: 'M' },
  { id: 'lg', label: 'Large', short: 'L' },
  { id: 'xl', label: 'Extra large', short: 'XL' },
];

const VISIBILITY_OPTIONS: Array<{ value: Visibility; label: string }> = [
  { value: 'public', label: 'Public' },
  { value: 'friends', label: 'Friends' },
  { value: 'private', label: 'Only me' },
];

const DM_POLICY_OPTIONS: Array<{ value: DmPolicy; label: string }> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'friends', label: 'Friends only' },
  { value: 'nobody', label: 'Nobody' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const {
    theme,
    setTheme,
    accent,
    setAccent,
    setCustomAccent,
    activeAccentHex,
    posterSize,
    setPosterSize,
  } = useTheme();

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('account');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const [hexInput, setHexInput] = useState(activeAccentHex);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [preferredCountry, setPreferredCountry] = useState('IN');
  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY);
  const [notifications, setNotifications] = useState<NotificationSettings>(DEFAULT_NOTIFICATIONS);
  const [savingProfile, setSavingProfile] = useState(false);

  // Connected app states
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [googleImage, setGoogleImage] = useState<string | null>(null);

  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [spotifyLastSync, setSpotifyLastSync] = useState<string | null>(null);

  const [steamId, setSteamId] = useState('');
  const [steamConnected, setSteamConnected] = useState(false);
  const [steamLastSync, setSteamLastSync] = useState<string | null>(null);

  const [letterboxdUser, setLetterboxdUser] = useState('');
  const [letterboxdConnected, setLetterboxdConnected] = useState(false);
  const [letterboxdLastSync, setLetterboxdLastSync] = useState<string | null>(null);

  const [discordTag, setDiscordTag] = useState('');
  const [discordConnected, setDiscordConnected] = useState(false);
  const [discordLastSync, setDiscordLastSync] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(activeAccentHex);
  }, [activeAccentHex]);

  useEffect(() => {
    fetch('/api/user/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.username) setUsername(d.username);
        if (d.email) setEmail(d.email);
        if (d.displayName !== undefined) setDisplayName(d.displayName);
        if (d.bio !== undefined) setBio(d.bio);
        if (d.country) {
          setPreferredCountry(d.country);
          localStorage.setItem('cultpop_user_country', d.country);
        }
        if (d.privacy) setPrivacy({ ...DEFAULT_PRIVACY, ...d.privacy });
        if (d.notifications) setNotifications({ ...DEFAULT_NOTIFICATIONS, ...d.notifications });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    const token = localStorage.getItem('cultpop_token');
    if (!token && status !== 'authenticated') {
      router.push('/auth');
      return;
    }

    const savedGoogle = localStorage.getItem('cultpop_conn_google');
    const savedUser = JSON.parse(localStorage.getItem('cultpop_user') || '{}');
    if (savedGoogle || session?.user || savedUser.authProvider === 'google') {
      setGoogleConnected(true);
      setGoogleEmail(
        session?.user?.email ||
          savedUser.email ||
          (typeof savedGoogle === 'string' && savedGoogle !== 'true' ? savedGoogle : null)
      );
      setGoogleImage(session?.user?.image || savedUser.image || null);
    }

    const savedSpotify = localStorage.getItem('cultpop_conn_spotify');
    if (savedSpotify || session?.provider === 'spotify') {
      setSpotifyConnected(true);
      setSpotifyLastSync(localStorage.getItem('cultpop_conn_spotify_sync') || 'Synced recently');
    }

    const savedSteam = localStorage.getItem('cultpop_conn_steam');
    if (savedSteam) {
      setSteamId(savedSteam);
      setSteamConnected(true);
      setSteamLastSync(localStorage.getItem('cultpop_conn_steam_sync') || 'Synced recently');
    }

    const savedLetterboxd = localStorage.getItem('letterboxd_user');
    if (savedLetterboxd) {
      setLetterboxdUser(savedLetterboxd);
      setLetterboxdConnected(true);
      setLetterboxdLastSync(localStorage.getItem('cultpop_conn_letterboxd_sync') || 'Synced recently');
    }

    const savedDiscord = localStorage.getItem('cultpop_conn_discord');
    if (savedDiscord) {
      setDiscordTag(savedDiscord);
      setDiscordConnected(true);
      setDiscordLastSync(localStorage.getItem('cultpop_conn_discord_sync') || 'Synced recently');
    }

    const savedCountry = localStorage.getItem('cultpop_user_country');
    if (savedCountry) setPreferredCountry(savedCountry);
  }, [router, session, status]);

  const patchSettings = async (payload: Record<string, unknown>, message = 'Settings saved') => {
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success(message);
        return true;
      }
      toast.error('Could not save settings');
      return false;
    } catch {
      toast.error('Could not save settings');
      return false;
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await patchSettings({ displayName: displayName.trim(), bio: bio.trim() }, 'Profile updated');
    setSavingProfile(false);
  };

  const handleCountryChange = async (code: string) => {
    setPreferredCountry(code);
    localStorage.setItem('cultpop_user_country', code);
    await patchSettings({ country: code }, 'Region updated');
  };

  const updatePrivacyField = <K extends keyof PrivacySettings>(key: K, value: PrivacySettings[K]) => {
    const next: PrivacySettings = { ...privacy, [key]: value };
    setPrivacy(next);
    patchSettings({ privacy: next }, 'Privacy updated');
  };

  const updateNotificationField = <K extends keyof NotificationSettings>(key: K, value: boolean) => {
    const next: NotificationSettings = { ...notifications, [key]: value };
    setNotifications(next);
    patchSettings({ notifications: next }, 'Notifications updated');
  };

  const handleLetterboxdCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        const lines = text.split('\n').filter((l) => l.trim().length > 0);
        const entryCount = Math.max(0, lines.length - 1);
        localStorage.setItem('cultpop_conn_letterboxd_sync', 'Just now');
        setLetterboxdLastSync('Just now');
        setLetterboxdConnected(true);
        toast.success(`Imported ${entryCount} entries from Letterboxd CSV`);
      } catch {
        toast.error('Failed to parse CSV file');
      }
    };
    reader.readAsText(file);
  };

  const handleSignOut = async () => {
    localStorage.removeItem('cultpop_user');
    localStorage.removeItem('cultpop_token');
    localStorage.removeItem('cultpop_conn_google');
    window.dispatchEvent(new Event('storage'));
    await signOut({ redirect: false });
    router.push('/');
  };

  const openSection = (id: SettingsSectionId) => {
    setActiveSection(id);
    setMobileShowDetail(true);
  };

  const currentSectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-28">
      {/* Unified Header */}
      <div className="w-full border-b border-[var(--border-subtle)] bg-[var(--surface)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)]">
              Settings
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 truncate">
              Manage your account, appearance, privacy, and connected apps.
            </p>
          </div>
          <Link
            href="/library"
            className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span className="hidden sm:inline">Back to library</span>
            <span className="sm:hidden">Library</span>
          </Link>
        </div>
      </div>

      {/* Main Layout: Sidebar on Desktop, List-to-Detail on Mobile */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-start">
          {/* Sidebar Navigation */}
          <aside className={`${mobileShowDetail ? 'hidden md:block' : 'block'} md:sticky md:top-20`}>
            <nav aria-label="Settings sections" className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden divide-y divide-[var(--border-subtle)] md:divide-y-0 md:p-1.5 md:space-y-0.5">
              {SECTIONS.map(({ id, label, description, Icon }) => {
                const isActive = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openSection(id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 md:py-2.5 md:rounded-[8px] text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'md:bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        size={16}
                        strokeWidth={1.5}
                        className={isActive ? 'text-[var(--accent)] shrink-0' : 'text-[var(--text-muted)] shrink-0'}
                      />
                      <div className="min-w-0">
                        <span className={`block text-sm leading-tight ${isActive ? 'font-medium text-[var(--text-primary)]' : ''}`}>
                          {label}
                        </span>
                        <span className="block md:hidden text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {description}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={15} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0 md:hidden" />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Detail Panel */}
          <main className={`${mobileShowDetail ? 'block' : 'hidden md:block'} min-w-0`}>
            {/* Mobile back button to section list */}
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-4 cursor-pointer"
            >
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>All settings</span>
            </button>

            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 space-y-6">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="text-base font-medium text-[var(--text-primary)]">{currentSectionMeta.label}</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{currentSectionMeta.description}</p>
              </div>

              {/* ACCOUNT */}
              {activeSection === 'account' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)]">
                      <span className="text-[11px] text-[var(--text-muted)] block">Username</span>
                      <span className="text-sm font-medium text-[var(--text-primary)] mt-0.5 block">
                        {username ? `@${username}` : session?.user?.name || '—'}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)]">
                      <span className="text-[11px] text-[var(--text-muted)] block">Email</span>
                      <span className="text-sm font-medium text-[var(--text-primary)] mt-0.5 block truncate">
                        {email || session?.user?.email || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 max-w-xs">
                    <label className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                      <Globe size={14} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                      <span>Country / region</span>
                    </label>
                    <p className="text-xs text-[var(--text-muted)]">
                      Used for trending charts, music releases, and streaming availability.
                    </p>
                    <select
                      value={preferredCountry}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="w-full h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] px-3 text-xs text-[var(--text-primary)] rounded-[8px] outline-none cursor-pointer"
                    >
                      <option value="IN">India (IN)</option>
                      <option value="US">United States (US)</option>
                      <option value="GB">United Kingdom (UK)</option>
                      <option value="CA">Canada (CA)</option>
                      <option value="AU">Australia (AU)</option>
                      <option value="DE">Germany (DE)</option>
                    </select>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">Sign out</p>
                      <p className="text-xs text-[var(--text-muted)]">End your current session on this device.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-2 h-9 px-4 bg-[var(--error)]/10 border border-[var(--error)]/30 text-[var(--error)] hover:bg-[var(--error)]/15 text-xs font-medium rounded-[8px] transition-colors cursor-pointer"
                    >
                      <LogOut size={14} strokeWidth={1.5} />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}

              {/* PROFILE */}
              {activeSection === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-primary)] block">Display name</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-9 px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-primary)] block">Bio</label>
                    <textarea
                      rows={3}
                      maxLength={280}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="What are you watching, listening to, or reading?"
                      className="w-full px-3 py-2 rounded-[8px] bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] outline-none resize-none"
                    />
                    <p className="text-[11px] text-[var(--text-muted)] text-right tabular-nums">{bio.length}/280</p>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="h-9 px-4 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      {savingProfile ? 'Saving…' : 'Save profile'}
                    </button>
                    {username && (
                      <Link
                        href={`/u/${encodeURIComponent(username)}`}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
                      >
                        View public profile
                      </Link>
                    )}
                  </div>
                </form>
              )}

              {/* APPEARANCE */}
              {activeSection === 'appearance' && (
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <label className="text-xs font-medium text-[var(--text-primary)] block">Theme</label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-3">
                      {THEME_OPTIONS.map((opt) => {
                        const isSelected = theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setTheme(opt.id);
                              toast.success(`Theme: ${opt.label}`);
                            }}
                            className="group flex flex-col items-center gap-1.5 cursor-pointer"
                          >
                            <span
                              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                                isSelected
                                  ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)] border-transparent'
                                  : 'border-[var(--border)] group-hover:border-[var(--text-secondary)]'
                              }`}
                              style={{ background: opt.swatchBg }}
                            >
                              {isSelected && <Check size={15} strokeWidth={2} style={{ color: opt.checkColor }} />}
                            </span>
                            <span
                              className={`text-[11px] leading-tight text-center ${
                                isSelected ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                    <label className="text-xs font-medium text-[var(--text-primary)] block">Poster size</label>
                    <div className="grid grid-cols-4 gap-2 max-w-sm">
                      {POSTER_SIZE_OPTIONS.map((opt) => {
                        const isSelected = posterSize === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPosterSize(opt.id);
                              toast.success(`Poster size: ${opt.label}`);
                            }}
                            className={`h-9 px-2 rounded-[8px] border text-xs font-medium cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--surface-elevated)] border-[var(--accent)] text-[var(--text-primary)]'
                                : 'bg-[var(--background)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]'
                            }`}
                          >
                            <span className="sm:hidden">{opt.short}</span>
                            <span className="hidden sm:inline">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-[var(--text-primary)]">Accent color</label>
                      <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{activeAccentHex}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {(Object.keys(ACCENT_PRESETS) as Array<keyof typeof ACCENT_PRESETS>).map((key) => {
                        const item = ACCENT_PRESETS[key];
                        const isActive = accent === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setAccent(key);
                              toast.success(`Accent: ${item.label}`);
                            }}
                            title={item.label}
                            aria-label={item.label}
                            className={`w-8 h-8 rounded-full cursor-pointer flex items-center justify-center transition-transform ${
                              isActive
                                ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface)]'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: item.color }}
                          >
                            {isActive && (
                              <Check size={14} strokeWidth={2} style={{ color: getAccessibleForeground(item.color) }} />
                            )}
                          </button>
                        );
                      })}
                      <label
                        className="relative w-8 h-8 rounded-full cursor-pointer flex items-center justify-center"
                        style={{
                          background:
                            'conic-gradient(from 0deg, #ff4b2b, #f59e0b, #10b981, #06b6d4, #4f46e5, #ec4899, #ff4b2b)',
                        }}
                        title="Custom color"
                      >
                        <input
                          type="color"
                          value={activeAccentHex}
                          onChange={(e) => {
                            const normalized = normalizeHexColor(e.target.value);
                            if (normalized) {
                              setHexInput(normalized);
                              setCustomAccent(normalized);
                            }
                          }}
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="text"
                        value={hexInput}
                        onChange={(e) => {
                          setHexInput(e.target.value);
                          const normalized = normalizeHexColor(e.target.value);
                          if (normalized) setCustomAccent(normalized);
                        }}
                        className="w-24 h-8 px-2.5 rounded-[8px] bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        aria-label="Hex accent color"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PRIVACY */}
              {activeSection === 'privacy' && (
                <div className="space-y-5">
                  {(
                    [
                      { key: 'profileVisibility', label: 'Profile visibility' },
                      { key: 'logsVisibility', label: 'Logs & ratings' },
                      { key: 'libraryVisibility', label: 'Library & shelves' },
                      { key: 'linesVisibility', label: 'Lines activity' },
                    ] as Array<{ key: 'profileVisibility' | 'logsVisibility' | 'libraryVisibility' | 'linesVisibility'; label: string }>
                  ).map(({ key, label }) => (
                    <div
                      key={key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4 border-b border-[var(--border-subtle)] last:border-b-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">{describeVisibility(privacy[key])}</p>
                      </div>
                      <select
                        value={privacy[key]}
                        onChange={(e) => updatePrivacyField(key, e.target.value as Visibility)}
                        className="h-9 min-w-[140px] px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] outline-none cursor-pointer"
                      >
                        {VISIBILITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-4 border-t border-[var(--border-subtle)]">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">Who can message me</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {describeDmPolicy(privacy.whoCanMessage)}
                      </p>
                    </div>
                    <select
                      value={privacy.whoCanMessage}
                      onChange={(e) => updatePrivacyField('whoCanMessage', e.target.value as DmPolicy)}
                      className="h-9 min-w-[140px] px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] outline-none cursor-pointer"
                    >
                      {DM_POLICY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* NOTIFICATIONS */}
              {activeSection === 'notifications' && (
                <div className="space-y-3.5">
                  {(
                    [
                      { key: 'messages', label: 'Direct messages', desc: 'New DMs and message requests' },
                      { key: 'groupInvites', label: 'Group invites', desc: 'When someone adds you to a group chat' },
                      { key: 'friendRequests', label: 'Friend activity', desc: 'Friend requests and close-friend logs' },
                      { key: 'lineJoinRequests', label: 'Line join requests', desc: 'Requests to join your private Lines' },
                      { key: 'followers', label: 'New followers', desc: 'When someone follows your profile' },
                      { key: 'likes', label: 'Likes & reactions', desc: 'Likes on your reviews, artifacts, and Lines' },
                      { key: 'announcements', label: 'Announcements', desc: 'Product updates from CultPop' },
                    ] as Array<{ key: keyof NotificationSettings; label: string; desc: string }>
                  ).map(({ key, label, desc }) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-4 py-1.5 cursor-pointer"
                    >
                      <div>
                        <span className="text-sm font-medium text-[var(--text-primary)] block">{label}</span>
                        <span className="text-xs text-[var(--text-muted)] block">{desc}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifications[key]}
                        onChange={(e) => updateNotificationField(key, e.target.checked)}
                        className="accent-[var(--accent)] w-4 h-4 cursor-pointer shrink-0"
                      />
                    </label>
                  ))}
                </div>
              )}

              {/* CONNECTED APPS */}
              {activeSection === 'connected' && (
                <div className="space-y-3">
                  {/* Google */}
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {googleImage ? (
                        <Image src={googleImage} alt="Google" width={32} height={32} className="w-8 h-8 rounded-full object-cover" unoptimized />
                      ) : (
                        <div className="w-8 h-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium">
                          G
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Google</span>
                          {googleConnected && (
                            <span className="text-[11px] text-[var(--success)] inline-flex items-center gap-1">
                              <CheckCircle2 size={12} /> Connected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] truncate">{googleEmail || 'Sign-in & YouTube sync'}</p>
                      </div>
                    </div>
                    {googleConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem('cultpop_conn_google');
                          setGoogleConnected(false);
                          setGoogleEmail(null);
                          setGoogleImage(null);
                          toast.success('Disconnected Google');
                        }}
                        className="h-8 px-3 rounded-[8px] border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => signIn('google', { callbackUrl: '/settings' })}
                        className="h-8 px-3 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </div>

                  {/* Spotify */}
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Spotify</span>
                        {spotifyConnected && (
                          <span className="text-[11px] text-[var(--success)] inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> Connected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">{spotifyConnected && spotifyLastSync ? spotifyLastSync : 'Music taste & artist sync'}</p>
                    </div>
                    {spotifyConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem('cultpop_conn_spotify');
                          localStorage.removeItem('cultpop_conn_spotify_sync');
                          setSpotifyConnected(false);
                          setSpotifyLastSync(null);
                          toast.success('Disconnected Spotify');
                        }}
                        className="h-8 px-3 rounded-[8px] border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          signIn('spotify', { callbackUrl: '/settings' });
                          localStorage.setItem('cultpop_conn_spotify', 'true');
                          localStorage.setItem('cultpop_conn_spotify_sync', 'Just now');
                          setSpotifyConnected(true);
                          setSpotifyLastSync('Just now');
                        }}
                        className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </div>

                  {/* Letterboxd */}
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Letterboxd</span>
                        {letterboxdConnected && (
                          <span className="text-[11px] text-[var(--success)] inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> Connected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {letterboxdConnected ? `@${letterboxdUser} · ${letterboxdLastSync || 'Synced'}` : 'Import diary & film history'}
                      </p>
                    </div>
                    {letterboxdConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem('letterboxd_user');
                          localStorage.removeItem('cultpop_conn_letterboxd_sync');
                          setLetterboxdConnected(false);
                          setLetterboxdUser('');
                          window.dispatchEvent(new Event('storage'));
                          toast.success('Disconnected Letterboxd');
                        }}
                        className="h-8 px-3 rounded-[8px] border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Username"
                          value={letterboxdUser}
                          onChange={(e) => setLetterboxdUser(e.target.value)}
                          className="h-8 w-32 px-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="button"
                          disabled={!letterboxdUser.trim()}
                          onClick={() => {
                            localStorage.setItem('letterboxd_user', letterboxdUser.trim());
                            localStorage.setItem('cultpop_conn_letterboxd_sync', 'Just now');
                            setLetterboxdConnected(true);
                            setLetterboxdLastSync('Just now');
                            window.dispatchEvent(new Event('storage'));
                            toast.success('Connected Letterboxd');
                          }}
                          className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium cursor-pointer disabled:opacity-40"
                        >
                          Connect
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Steam */}
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Steam</span>
                        {steamConnected && (
                          <span className="text-[11px] text-[var(--success)] inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> Connected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {steamConnected ? `${steamId} · ${steamLastSync || 'Synced'}` : 'Link your game library'}
                      </p>
                    </div>
                    {steamConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem('cultpop_conn_steam');
                          localStorage.removeItem('cultpop_conn_steam_sync');
                          setSteamConnected(false);
                          setSteamId('');
                          toast.success('Disconnected Steam');
                        }}
                        className="h-8 px-3 rounded-[8px] border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Steam ID"
                          value={steamId}
                          onChange={(e) => setSteamId(e.target.value)}
                          className="h-8 w-32 px-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="button"
                          disabled={!steamId.trim()}
                          onClick={() => {
                            localStorage.setItem('cultpop_conn_steam', steamId.trim());
                            localStorage.setItem('cultpop_conn_steam_sync', 'Just now');
                            setSteamConnected(true);
                            setSteamLastSync('Just now');
                            toast.success('Connected Steam');
                          }}
                          className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium cursor-pointer disabled:opacity-40"
                        >
                          Connect
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Discord */}
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Discord</span>
                        {discordConnected && (
                          <span className="text-[11px] text-[var(--success)] inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> Connected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {discordConnected ? `${discordTag} · ${discordLastSync || 'Synced'}` : 'Share activity to Rich Presence'}
                      </p>
                    </div>
                    {discordConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem('cultpop_conn_discord');
                          localStorage.removeItem('cultpop_conn_discord_sync');
                          setDiscordConnected(false);
                          setDiscordTag('');
                          toast.success('Disconnected Discord');
                        }}
                        className="h-8 px-3 rounded-[8px] border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Tag / ID"
                          value={discordTag}
                          onChange={(e) => setDiscordTag(e.target.value)}
                          className="h-8 w-32 px-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="button"
                          disabled={!discordTag.trim()}
                          onClick={() => {
                            localStorage.setItem('cultpop_conn_discord', discordTag.trim());
                            localStorage.setItem('cultpop_conn_discord_sync', 'Just now');
                            setDiscordConnected(true);
                            setDiscordLastSync('Just now');
                            toast.success('Connected Discord');
                          }}
                          className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium cursor-pointer disabled:opacity-40"
                        >
                          Connect
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* DATA */}
              {activeSection === 'data' && (
                <div className="space-y-6">
                  <div className="p-4 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">Import Letterboxd CSV</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Upload your exported `diary.csv` or `watched.csv` to sync movie history.
                      </p>
                    </div>
                    <label className="shrink-0 inline-flex items-center gap-2 h-9 px-3.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer transition-colors">
                      <Upload size={14} strokeWidth={1.5} />
                      <span>Upload CSV</span>
                      <input type="file" accept=".csv" onChange={handleLetterboxdCSVImport} className="sr-only" />
                    </label>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="text-[var(--text-muted)]">Policies &amp; community standards</span>
                    <div className="flex items-center gap-3 font-medium">
                      <Link href="/terms" className="text-[var(--text-primary)] hover:text-[var(--accent)] underline underline-offset-4">
                        Terms of Service
                      </Link>
                      <span className="text-[var(--border)]">·</span>
                      <Link href="/privacy" className="text-[var(--text-primary)] hover:text-[var(--accent)] underline underline-offset-4">
                        Privacy Policy
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
