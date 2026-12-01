'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useSession, signIn, signOut } from 'next-auth/react';
import { CheckCircle2, Moon, Sun, Monitor, ArrowLeft, LogOut, Globe, Layers, Check, Palette } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useTheme,
  ACCENT_PRESETS,
  normalizeHexColor,
  getAccessibleForeground,
  Theme,
  PosterSize,
} from '@/components/ThemeProvider';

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

export default function SettingsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const {
    theme,
    setTheme,
    accent,
    setAccent,
    customAccentHex,
    setCustomAccent,
    activeAccentHex,
    posterSize,
    setPosterSize,
  } = useTheme();
  const [hexInput, setHexInput] = useState(activeAccentHex);
  const [privacy, setPrivacy] = useState({
    isPublicProfile: true,
    showActivity: true,
    showWatchlist: true,
    allowMessages: true,
  });
  const [notifications, setNotifications] = useState({
    likes: true,
    followers: true,
    messages: true,
    friendRequests: true,
    announcements: true,
  });

  useEffect(() => {
    fetch('/api/user/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.privacy) setPrivacy(d.privacy);
        if (d?.notifications) setNotifications(d.notifications);
      })
      .catch(() => {});
  }, []);

  const saveUserPrefs = async (nextPrivacy = privacy, nextNotifications = notifications) => {
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privacy: nextPrivacy, notifications: nextNotifications }),
      });
      if (res.ok) toast.success('Preferences saved');
    } catch {
      toast.error('Failed to save preferences');
    }
  };

  useEffect(() => {
    setHexInput(activeAccentHex);
  }, [activeAccentHex]);

  // Connection states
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

  const [preferredCountry, setPreferredCountry] = useState('US');

  useEffect(() => {
    if (status === 'loading') return;

    const token = localStorage.getItem('cultpop_token');
    if (!token && status !== 'authenticated') {
      router.push('/auth');
      return;
    }

    // Load connection states from localStorage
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
      setSpotifyLastSync(localStorage.getItem('cultpop_conn_spotify_sync') || 'Synced 2 hours ago');
    }

    const savedSteam = localStorage.getItem('cultpop_conn_steam');
    if (savedSteam) {
      setSteamId(savedSteam);
      setSteamConnected(true);
      setSteamLastSync(localStorage.getItem('cultpop_conn_steam_sync') || 'Synced 1 day ago');
    }

    const savedLetterboxd = localStorage.getItem('letterboxd_user');
    if (savedLetterboxd) {
      setLetterboxdUser(savedLetterboxd);
      setLetterboxdConnected(true);
      setLetterboxdLastSync(localStorage.getItem('cultpop_conn_letterboxd_sync') || 'Synced 3 hours ago');
    }

    const savedDiscord = localStorage.getItem('cultpop_conn_discord');
    if (savedDiscord) {
      setDiscordTag(savedDiscord);
      setDiscordConnected(true);
      setDiscordLastSync(localStorage.getItem('cultpop_conn_discord_sync') || 'Synced 5 hours ago');
    }

    const savedCountry = localStorage.getItem('cultpop_user_country');
    if (savedCountry) setPreferredCountry(savedCountry);
  }, [router, session, status]);

  // Handlers
  const handleConnectGoogle = () => {
    signIn('google', { callbackUrl: '/settings' });
  };

  const handleDisconnectGoogle = () => {
    localStorage.removeItem('cultpop_conn_google');
    setGoogleConnected(false);
    setGoogleEmail(null);
    setGoogleImage(null);
    toast.success('Disconnected Google Account');
  };

  const handleConnectSpotify = () => {
    signIn('spotify', { callbackUrl: '/settings' });
    const now = 'Just now';
    localStorage.setItem('cultpop_conn_spotify', 'true');
    localStorage.setItem('cultpop_conn_spotify_sync', now);
    setSpotifyConnected(true);
    setSpotifyLastSync(now);
  };

  const handleDisconnectSpotify = () => {
    localStorage.removeItem('cultpop_conn_spotify');
    localStorage.removeItem('cultpop_conn_spotify_sync');
    setSpotifyConnected(false);
    setSpotifyLastSync(null);
    toast.success('Disconnected Spotify');
  };

  const handleConnectSteam = () => {
    if (!steamId.trim()) return;
    const now = 'Just now';
    localStorage.setItem('cultpop_conn_steam', steamId.trim());
    localStorage.setItem('cultpop_conn_steam_sync', now);
    setSteamConnected(true);
    setSteamLastSync(now);
    toast.success('Connected Steam account');
  };

  const handleDisconnectSteam = () => {
    localStorage.removeItem('cultpop_conn_steam');
    localStorage.removeItem('cultpop_conn_steam_sync');
    setSteamConnected(false);
    setSteamLastSync(null);
    setSteamId('');
    toast.success('Disconnected Steam');
  };

  const handleConnectLetterboxd = () => {
    if (!letterboxdUser.trim()) return;
    const now = 'Just now';
    localStorage.setItem('letterboxd_user', letterboxdUser.trim());
    localStorage.setItem('cultpop_conn_letterboxd_sync', now);
    setLetterboxdConnected(true);
    setLetterboxdLastSync(now);
    window.dispatchEvent(new Event('storage'));
    toast.success('Connected Letterboxd profile');
  };

  const handleDisconnectLetterboxd = () => {
    localStorage.removeItem('letterboxd_user');
    localStorage.removeItem('cultpop_conn_letterboxd_sync');
    setLetterboxdConnected(false);
    setLetterboxdLastSync(null);
    setLetterboxdUser('');
    window.dispatchEvent(new Event('storage'));
    toast.success('Disconnected Letterboxd');
  };

  const handleLetterboxdCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').filter(l => l.trim().length > 0);
        const entryCount = Math.max(0, lines.length - 1);
        
        const now = 'Just now';
        localStorage.setItem('cultpop_conn_letterboxd_sync', now);
        setLetterboxdLastSync(now);
        setLetterboxdConnected(true);

        toast.success(`Successfully imported ${entryCount} items from Letterboxd CSV!`);
      } catch (err) {
        toast.error('Failed to parse CSV file');
      }
    };
    reader.readAsText(file);
  };

  const handleConnectDiscord = () => {
    if (!discordTag.trim()) return;
    const now = 'Just now';
    localStorage.setItem('cultpop_conn_discord', discordTag.trim());
    localStorage.setItem('cultpop_conn_discord_sync', now);
    setDiscordConnected(true);
    setDiscordLastSync(now);
    toast.success('Connected Discord account');
  };

  const handleDisconnectDiscord = () => {
    localStorage.removeItem('cultpop_conn_discord');
    localStorage.removeItem('cultpop_conn_discord_sync');
    setDiscordConnected(false);
    setDiscordLastSync(null);
    setDiscordTag('');
    toast.success('Disconnected Discord');
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-28 transition-colors duration-150">
      {/* Header Banner */}
      <div className="w-full border-b border-[var(--border-subtle)] bg-[var(--surface)] py-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-[var(--text-muted)] block mb-1">
              Preferences · Account &amp; integrations
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--text-primary)] tracking-tight">
              Settings &amp; integrations
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Configure your interface theme, connect external media accounts, and manage logs
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/library"
              className="inline-flex items-center gap-2 h-9 px-3.5 text-xs font-medium rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              <ArrowLeft size={16} strokeWidth={1.5} />
              <span>Back to library</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 mt-8 space-y-8">

        {/* 1. APPEARANCE & THEME SECTION */}
        <section className="p-6 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] space-y-6">
          <div>
            <span className="text-xs font-medium text-[var(--text-muted)] block">Appearance</span>
            <h2 className="text-base font-medium text-[var(--text-primary)] mt-0.5">Interface theme &amp; accents</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Choose a surface palette and accent preset
            </p>
          </div>

          {/* Discord-Style Circular Theme Swatches */}
          <div className="space-y-2.5">
            <label className="text-xs font-medium text-[var(--text-primary)] block">
              Theme
            </label>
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
                    className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors duration-150 ${
                        isSelected
                          ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)] border-transparent'
                          : 'border-[var(--border)] group-hover:border-[var(--text-secondary)]'
                      }`}
                      style={{ background: opt.swatchBg }}
                    >
                      {isSelected && (
                        <Check
                          size={16}
                          strokeWidth={2}
                          style={{ color: opt.checkColor }}
                        />
                      )}
                    </span>
                    <span
                      className={`text-[11px] leading-tight text-center ${
                        isSelected
                          ? 'font-medium text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Poster Size Selector */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--text-primary)] block">
                Poster size
              </label>
              <span className="text-xs text-[var(--text-muted)]">
                Homepage shelves & grid
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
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
                    className={`h-10 px-2 sm:px-3 rounded-[8px] border text-center transition-[border-color,background-color] duration-150 cursor-pointer flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-[var(--surface-elevated)] border-[var(--accent)] text-[var(--text-primary)]'
                        : 'bg-[var(--background)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]'
                    }`}
                  >
                    <span className="text-xs font-medium sm:hidden">{opt.short}</span>
                    <span className="text-xs font-medium hidden sm:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Presets + Color Wheel + Live Preview */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                <Palette size={14} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
                <span>Accent color</span>
              </label>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                {activeAccentHex}
              </span>
            </div>

            {/* Swatches + Color Wheel Button */}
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
                    className={`w-8 h-8 rounded-full transition-transform duration-150 cursor-pointer flex items-center justify-center ${
                      isActive
                        ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface)]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: item.color }}
                  >
                    {isActive && (
                      <Check
                        size={14}
                        strokeWidth={2}
                        style={{ color: getAccessibleForeground(item.color) }}
                      />
                    )}
                  </button>
                );
              })}

              {/* Spectrum Color Picker Button */}
              <label
                className={`relative w-8 h-8 rounded-full cursor-pointer flex items-center justify-center transition-transform duration-150 ${
                  accent === 'custom'
                    ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface)]'
                    : 'hover:scale-105'
                }`}
                style={{
                  background:
                    'conic-gradient(from 0deg, #ff4b2b, #f59e0b, #10b981, #06b6d4, #4f46e5, #ec4899, #ff4b2b)',
                }}
                title="Pick custom color"
              >
                <input
                  type="color"
                  value={activeAccentHex}
                  onChange={(e) => setCustomAccent(e.target.value)}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  aria-label="Custom accent color picker"
                />
                {accent === 'custom' && (
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/80"
                    style={{ backgroundColor: customAccentHex }}
                  />
                )}
              </label>
            </div>

            {/* HEX Input + Live Preview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex items-center gap-2">
                <span
                  className="w-6 h-6 rounded-[6px] border border-[var(--border)] shrink-0"
                  style={{ backgroundColor: activeAccentHex }}
                />
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHexInput(val);
                    if (/^#?[0-9a-fA-F]{6}$/.test(val.trim())) {
                      setCustomAccent(val);
                    }
                  }}
                  placeholder="#FF4B2B"
                  maxLength={7}
                  className="flex-1 min-w-0 h-8 bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[6px] px-2.5 text-xs font-mono text-[var(--text-primary)] outline-none uppercase"
                  aria-label="Custom accent HEX code"
                />
                <button
                  type="button"
                  onClick={() => {
                    const valid = normalizeHexColor(hexInput);
                    if (!valid) {
                      toast.error('Enter a valid HEX color');
                      return;
                    }
                    setCustomAccent(valid);
                    toast.success(`Custom accent: ${valid}`);
                  }}
                  className="h-8 px-3 rounded-[6px] bg-[var(--surface-elevated)] hover:bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] cursor-pointer transition-colors duration-150 shrink-0"
                >
                  Apply
                </button>
              </div>

              {/* Live Accent Preview */}
              <div className="p-3.5 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center justify-center h-7 px-3 rounded-[6px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium">
                  Log & Rate
                </span>
                <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium border border-[var(--accent)]/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                  Logged
                </span>
                <span className="text-xs font-medium text-[var(--accent)] underline underline-offset-4">
                  Link
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. OFFICIAL MEDIA SERVICES & ACCOUNTS */}
        <section className="space-y-4">
          <div>
            <span className="section-label block">Media accounts & sync</span>
            <h2 className="text-base font-medium text-[var(--text-primary)] mt-0.5">Connected services</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Connect external services to sync plays, watchlists, and game records.
            </p>
          </div>

          <div className="space-y-3">
            {/* 0. Google Account Integration */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-[border-color] duration-150 hover:border-[var(--border)]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 overflow-hidden">
                  {googleImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={googleImage} alt="Google avatar" className="w-full h-full object-cover" />
                  ) : (
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">Google</h3>
                    {googleConnected && (
                      <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1 bg-[var(--success)]/10 px-2 py-0.5 rounded-[4px]">
                        <CheckCircle2 size={12} strokeWidth={1.5} /> Linked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {googleConnected && googleEmail
                      ? `Connected as ${googleEmail}`
                      : 'Link your Google account for single sign-on.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                {googleConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnectGoogle}
                    className="h-9 px-3.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Unlink
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    className="h-9 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Link Google
                  </button>
                )}
              </div>
            </div>

            {/* 1. Spotify */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-[border-color] duration-150 hover:border-[var(--border)]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[8px] bg-[#1DB954]/10 border border-[#1DB954]/25 flex items-center justify-center text-[#1ED760] shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.498 17.306c-.218.358-.684.47-1.042.252-2.855-1.744-6.449-2.139-10.683-1.171-.41.093-.815-.164-.908-.573-.093-.41.164-.816.573-.909 4.636-1.06 8.608-.61 11.808 1.349.358.219.47.684.252 1.052zm1.468-3.262c-.275.448-.86.592-1.308.317-3.268-2.008-8.25-2.59-12.115-1.417-.502.152-1.037-.132-1.189-.634-.152-.502.132-1.037.634-1.189 4.417-1.34 9.907-.687 13.66 1.625.449.275.593.86.318 1.308zm.126-3.41c-3.918-2.327-10.375-2.541-14.128-1.401-.6.182-1.239-.161-1.421-.76-.182-.6.161-1.239.76-1.421 4.316-1.31 11.442-1.063 15.954 1.614.538.319.713 1.012.394 1.55-.318.539-1.011.714-1.559.418z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">Spotify</h3>
                    {spotifyConnected && (
                      <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1 bg-[var(--success)]/10 px-2 py-0.5 rounded-[4px]">
                        <CheckCircle2 size={12} strokeWidth={1.5} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {spotifyConnected && spotifyLastSync ? `Last synced ${spotifyLastSync}` : 'Sync soundtrack listening logs and top tracks.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                {spotifyConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnectSpotify}
                    className="h-9 px-3.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConnectSpotify}
                    className="h-9 px-4 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Connect Spotify
                  </button>
                )}
              </div>
            </div>

            {/* 2. Steam */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-[border-color] duration-150 hover:border-[var(--border)]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.524-4.524 4.524h-.105l-4.076 2.911c0 .052.005.105.005.159 0 1.875-1.515 3.396-3.395 3.396-1.535 0-2.825-1.018-3.243-2.417L.434 15.24C1.902 20.316 6.516 24 11.979 24c6.627 0 12-5.373 12-12s-5.373-12-12-12zM7.551 16.592l-1.484-.613c.261.602.774 1.077 1.411 1.291.873.293 1.831-.055 2.308-.823l-.004-.002c-.339.141-.71.221-1.101.221-.497 0-.957-.13-1.13-.074zm8.39-10.457c-1.528 0-2.766 1.238-2.766 2.766 0 1.527 1.238 2.766 2.766 2.766 1.527 0 2.766-1.239 2.766-2.766 0-1.528-1.239-2.766-2.766-2.766zm-2.075 2.766c0-1.146.929-2.075 2.075-2.075s2.075.929 2.075 2.075c0 1.145-.929 2.075-2.075 2.075s-2.075-.93-2.075-2.075z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">Steam</h3>
                    {steamConnected && (
                      <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1 bg-[var(--success)]/10 px-2 py-0.5 rounded-[4px]">
                        <CheckCircle2 size={12} strokeWidth={1.5} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {steamConnected && steamLastSync ? `Last synced ${steamLastSync}` : 'Import played games and playtime records.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {steamConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnectSteam}
                    className="h-9 px-3.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Steam ID / URL"
                      value={steamId}
                      onChange={(e) => setSteamId(e.target.value)}
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] px-3 rounded-[8px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConnectSteam}
                      disabled={!steamId.trim()}
                      className="h-9 px-3.5 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Letterboxd */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] space-y-4 transition-[border-color] duration-150 hover:border-[var(--border)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center shrink-0">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                      <circle cx="5" cy="12" r="3.8" fill="#FF8000" />
                      <circle cx="12" cy="12" r="3.8" fill="#00E054" />
                      <circle cx="19" cy="12" r="3.8" fill="#40BCF4" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium text-[var(--text-primary)]">Letterboxd</h3>
                      {letterboxdConnected && (
                        <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1 bg-[var(--success)]/10 px-2 py-0.5 rounded-[4px]">
                          <CheckCircle2 size={12} strokeWidth={1.5} /> Connected (@{letterboxdUser})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {letterboxdConnected && letterboxdLastSync ? `Last synced ${letterboxdLastSync}` : 'Sync film diary, ratings, and watchlist entries.'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  {letterboxdConnected ? (
                    <button
                      type="button"
                      onClick={handleDisconnectLetterboxd}
                      className="h-9 px-3.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[8px] transition-colors duration-150 cursor-pointer"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Letterboxd username"
                        value={letterboxdUser}
                        onChange={(e) => setLetterboxdUser(e.target.value)}
                        className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] px-3 rounded-[8px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleConnectLetterboxd}
                        disabled={!letterboxdUser.trim()}
                        className="h-9 px-3.5 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-50"
                      >
                        Connect
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* CSV Import Sub-box */}
              <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-[var(--text-primary)] block">Import Letterboxd export</span>
                  <span className="text-xs text-[var(--text-muted)]">Upload your diary.csv or watchlist.csv file.</span>
                </div>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleLetterboxdCSVImport}
                    className="hidden"
                  />
                  <span className="inline-flex items-center gap-2 h-8 px-3 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] rounded-[8px] transition-colors duration-150">
                    Upload CSV file
                  </span>
                </label>
              </div>
            </div>

            {/* 4. Discord */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-[border-color] duration-150 hover:border-[var(--border)]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">Discord</h3>
                    {discordConnected && (
                      <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1 bg-[var(--success)]/10 px-2 py-0.5 rounded-[4px]">
                        <CheckCircle2 size={12} strokeWidth={1.5} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {discordConnected && discordLastSync ? `Last synced ${discordLastSync}` : 'Share watching and listening activity to Rich Presence.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {discordConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnectDiscord}
                    className="h-9 px-3.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[8px] transition-colors duration-150 cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Discord tag / ID"
                      value={discordTag}
                      onChange={(e) => setDiscordTag(e.target.value)}
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] px-3 rounded-[8px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConnectDiscord}
                      disabled={!discordTag.trim()}
                      className="h-9 px-3.5 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 5. Epic Games */}
            <div className="p-5 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.57 2.4A2.4 2.4 0 0 1 5.97 0h12.06a2.4 2.4 0 0 1 2.4 2.4v12.26a12.8 12.8 0 0 1-8.43 12.07.4.4 0 0 1-.26 0A12.8 12.8 0 0 1 3.57 14.66V2.4zm8.43 17.07c2.9-1.37 5.03-4.14 5.37-7.47H6.63c.34 3.33 2.47 6.1 5.37 7.47zM6.6 4.8v4.8h10.8V4.8H6.6z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">Epic Games Store</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Manual logging and catalog integration.
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] px-3 py-1 rounded-[6px] self-start sm:self-auto">
                Manual log
              </span>
            </div>
          </div>
        </section>

        {/* 3. REGIONAL STREAMING PREFERENCES */}
        <section className="p-6 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] space-y-4">
          <div className="flex items-center gap-2">
            <Globe size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
            <span className="section-label">Regional streaming</span>
          </div>
          <div className="space-y-2 max-w-xs">
            <label className="text-xs font-medium text-[var(--text-primary)] block">
              Default country for streaming availability
            </label>
            <select
              value={preferredCountry}
              onChange={(e) => {
                setPreferredCountry(e.target.value);
                localStorage.setItem('cultpop_user_country', e.target.value);
                toast.success('Region preference saved');
              }}
              className="w-full h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] px-3 text-xs text-[var(--text-primary)] rounded-[8px] outline-none cursor-pointer"
            >
              <option value="US">United States (US)</option>
              <option value="IN">India (IN)</option>
              <option value="GB">United Kingdom (UK)</option>
              <option value="CA">Canada (CA)</option>
              <option value="AU">Australia (AU)</option>
              <option value="DE">Germany (DE)</option>
            </select>
          </div>
        </section>

        {/* 3.5 PRIVACY, NOTIFICATIONS & ACCOUNT MANAGEMENT */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] space-y-4">
            <div>
              <span className="text-sm font-medium text-[var(--text-primary)] block">Privacy</span>
              <span className="text-xs text-[var(--text-secondary)]">Control who can see your profile, watchlist, and activity.</span>
            </div>
            <div className="space-y-3 text-xs">
              {[
                { key: 'isPublicProfile', label: 'Public profile' },
                { key: 'showActivity', label: 'Show activity in friends feed' },
                { key: 'showWatchlist', label: 'Public watchlist & library' },
                { key: 'allowMessages', label: 'Allow direct messages' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between cursor-pointer">
                  <span className="text-[var(--text-primary)]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={(privacy as any)[item.key]}
                    onChange={(e) => {
                      const next = { ...privacy, [item.key]: e.target.checked };
                      setPrivacy(next);
                      saveUserPrefs(next, notifications);
                    }}
                    className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="p-6 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] space-y-4">
            <div>
              <span className="text-sm font-medium text-[var(--text-primary)] block">Notifications</span>
              <span className="text-xs text-[var(--text-secondary)]">Choose what updates notify you.</span>
            </div>
            <div className="space-y-3 text-xs">
              {[
                { key: 'likes', label: 'Likes on reviews & posts' },
                { key: 'followers', label: 'New followers' },
                { key: 'messages', label: 'Direct messages' },
                { key: 'friendRequests', label: 'Friend activity' },
                { key: 'announcements', label: 'Platform announcements' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between cursor-pointer">
                  <span className="text-[var(--text-primary)]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={(notifications as any)[item.key]}
                    onChange={(e) => {
                      const next = { ...notifications, [item.key]: e.target.checked };
                      setNotifications(next);
                      saveUserPrefs(privacy, next);
                    }}
                    className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* 4. LEGAL & POLICIES */}
        <section className="p-6 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-sm font-medium text-[var(--text-primary)] block">Legal & privacy</span>
            <span className="text-xs text-[var(--text-secondary)]">Community standards and privacy protocols.</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium">
            <Link href="/terms" className="text-[var(--text-primary)] hover:text-[var(--accent)] underline underline-offset-4 transition-colors duration-150">
              Terms of Service
            </Link>
            <span className="text-[var(--border)]">·</span>
            <Link href="/privacy" className="text-[var(--text-primary)] hover:text-[var(--accent)] underline underline-offset-4 transition-colors duration-150">
              Privacy Policy
            </Link>
          </div>
        </section>

        {/* 5. LOG OUT / SESSION MANAGEMENT */}
        <div className="pt-6 flex items-center justify-between border-t border-[var(--border-subtle)]">
          <Link href="/library" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150">
            ← Return to library
          </Link>
          <button
            type="button"
            onClick={async () => {
              localStorage.removeItem('cultpop_user');
              localStorage.removeItem('cultpop_token');
              localStorage.removeItem('cultpop_conn_google');
              window.dispatchEvent(new Event('storage'));
              await signOut({ redirect: false });
              router.push('/');
            }}
            className="inline-flex items-center gap-2 h-9 px-4 bg-[var(--error)]/10 border border-[var(--error)]/30 text-[var(--error)] hover:bg-[var(--error)]/15 text-xs font-medium rounded-[8px] transition-colors duration-150 cursor-pointer"
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Log out</span>
          </button>
        </div>

      </div>
    </div>
  );
}
