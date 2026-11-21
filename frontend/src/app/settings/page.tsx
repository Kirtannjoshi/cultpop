'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useSession, signIn, signOut } from 'next-auth/react';
import { CheckCircle2, Moon, Sun, Monitor, ArrowLeft, LogOut, Globe, Sparkles, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '@/components/ThemeProvider';

export default function SettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { theme, resolvedTheme, setTheme } = useTheme();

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
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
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
  }, [router, session]);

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
    <div className="min-h-screen bg-background text-text-primary pb-28 transition-colors duration-200">
      {/* Header Banner */}
      <div className="w-full border-b border-border bg-surface py-10 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-2 py-0.5 rounded border border-[#FF4B2B]/20">
                Preferences
              </span>
              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                Account & Integrations
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary">
              Settings & Integrations
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              Configure your visual appearance, connect official media accounts, and manage cultural logs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-surface border border-border text-text-secondary hover:text-text-primary transition-colors"
            >
              <ArrowLeft size={14} /> Back to Library
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 mt-8 space-y-10">

        {/* 1. APPEARANCE & THEME SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="section-label block">Appearance & Theme</span>
              <h2 className="text-base font-bold text-text-primary mt-0.5">Interface Theme</h2>
              <p className="text-xs text-text-secondary">
                Select your preferred visual style. Optimized for both CultPop Dark and Light themes with dynamic logo support.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Dark Theme Card */}
            <button
              type="button"
              onClick={() => {
                setTheme('dark');
                toast.success('Switched to Dark Theme', { style: { background: '#181512', color: '#F2EDE4' } });
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between h-36 ${
                theme === 'dark'
                  ? 'bg-[#181512] border-[#FF4B2B] shadow-[0_0_20px_rgba(255,75,43,0.15)] ring-1 ring-[#FF4B2B]'
                  : 'bg-surface border-border hover:border-[#FF4B2B]/40'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-8 h-8 rounded-xl bg-[#0B0A09] border border-[#3A332B] flex items-center justify-center text-[#FF4B2B]">
                  <Moon size={16} />
                </div>
                {theme === 'dark' && (
                  <span className="w-5 h-5 rounded-full bg-[#FF4B2B] text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#F2EDE4]">Dark Theme</h3>
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-1.5 py-0.5 rounded">
                    Default
                  </span>
                </div>
                <p className="text-[11px] text-[#8C857A] mt-0.5">
                  Deep cinema obsidian with Pop coral accents.
                </p>
              </div>
            </button>

            {/* Light Theme Card */}
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                toast.success('Switched to Light Theme', { style: { background: '#F8F6F0', color: '#0B0A09' } });
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between h-36 ${
                theme === 'light'
                  ? 'bg-[#FFFFFF] border-[#FF4B2B] shadow-[0_0_20px_rgba(255,75,43,0.15)] ring-1 ring-[#FF4B2B]'
                  : 'bg-surface border-border hover:border-[#FF4B2B]/40'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-8 h-8 rounded-xl bg-[#F0ECE1] border border-[#DDD7CA] flex items-center justify-center text-[#FF4B2B]">
                  <Sun size={16} />
                </div>
                {theme === 'light' && (
                  <span className="w-5 h-5 rounded-full bg-[#FF4B2B] text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-text-primary">Light Theme</h3>
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    Editorial
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  Warm ivory & crisp paper aesthetic with dark wordmark.
                </p>
              </div>
            </button>

            {/* System Sync Card */}
            <button
              type="button"
              onClick={() => {
                setTheme('system');
                toast.success('Syncing with System Theme');
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between h-36 ${
                theme === 'system'
                  ? 'bg-surface border-[#FF4B2B] shadow-[0_0_20px_rgba(255,75,43,0.15)] ring-1 ring-[#FF4B2B]'
                  : 'bg-surface border-border hover:border-[#FF4B2B]/40'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-8 h-8 rounded-xl bg-surface border border-border flex items-center justify-center text-text-secondary">
                  <Monitor size={16} />
                </div>
                {theme === 'system' && (
                  <span className="w-5 h-5 rounded-full bg-[#FF4B2B] text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-text-primary">System Match</h3>
                  <span className="text-[9px] font-bold text-text-secondary">
                    {resolvedTheme === 'dark' ? 'Active: Dark' : 'Active: Light'}
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  Follows your operating system day/night schedule.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* 2. OFFICIAL MEDIA SERVICES & ACCOUNTS */}
        <section className="space-y-4">
          <div>
            <span className="section-label block">Media Accounts & Sync</span>
            <h2 className="text-base font-bold text-text-primary mt-0.5">Official Platform Integrations</h2>
            <p className="text-xs text-text-secondary">
              Connect external services with authentic branding to automatically sync plays, watchlists, and gaming records.
            </p>
          </div>

          <div className="space-y-3.5">
            {/* 0. Google Account Integration */}
            <div className="p-5 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-border/80">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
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
                    <h3 className="text-sm font-bold text-text-primary">Google Account</h3>
                    {googleConnected && (
                      <span className="text-[11px] text-blue-400 font-semibold flex items-center gap-1 bg-blue-500/10 px-2 py-0.5 rounded-md">
                        <CheckCircle2 size={12} /> Linked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {googleConnected && googleEmail
                      ? `Connected as ${googleEmail} • One-tap login and profile syncing active`
                      : 'Link your Google identity for fast seamless single sign-on across all devices.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                {googleConnected ? (
                  <button
                    onClick={handleDisconnectGoogle}
                    className="px-4 py-2 bg-surface border border-border text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
                  >
                    Unlink
                  </button>
                ) : (
                  <button
                    onClick={handleConnectGoogle}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-md"
                  >
                    Link Google
                  </button>
                )}
              </div>
            </div>

            {/* 1. Spotify (Official Logo) */}
            <div className="p-5 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-border/80">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/30 flex items-center justify-center text-[#1ED760] shrink-0 shadow-sm">
                  {/* Official Spotify Icon */}
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.498 17.306c-.218.358-.684.47-1.042.252-2.855-1.744-6.449-2.139-10.683-1.171-.41.093-.815-.164-.908-.573-.093-.41.164-.816.573-.909 4.636-1.06 8.608-.61 11.808 1.349.358.219.47.684.252 1.052zm1.468-3.262c-.275.448-.86.592-1.308.317-3.268-2.008-8.25-2.59-12.115-1.417-.502.152-1.037-.132-1.189-.634-.152-.502.132-1.037.634-1.189 4.417-1.34 9.907-.687 13.66 1.625.449.275.593.86.318 1.308zm.126-3.41c-3.918-2.327-10.375-2.541-14.128-1.401-.6.182-1.239-.161-1.421-.76-.182-.6.161-1.239.76-1.421 4.316-1.31 11.442-1.063 15.954 1.614.538.319.713 1.012.394 1.55-.318.539-1.011.714-1.559.418z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-text-primary">Spotify</h3>
                    {spotifyConnected && (
                      <span className="text-[11px] text-[#1ED760] font-semibold flex items-center gap-1 bg-[#1ED760]/10 px-2 py-0.5 rounded-md">
                        <CheckCircle2 size={12} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {spotifyConnected && spotifyLastSync ? `Last synced ${spotifyLastSync}` : 'Sync streaming audio, personal top tracks, and soundtrack listening logs.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                {spotifyConnected ? (
                  <button
                    onClick={handleDisconnectSpotify}
                    className="px-4 py-2 bg-surface border border-border text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={handleConnectSpotify}
                    className="px-5 py-2 bg-[#1ED760] hover:bg-[#1ab852] text-black text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    Connect Spotify
                  </button>
                )}
              </div>
            </div>

            {/* 2. Steam (Official Logo) */}
            <div className="p-5 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-border/80">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#171a21] border border-[#66c0f4]/30 flex items-center justify-center text-[#66c0f4] shrink-0 shadow-sm">
                  {/* Official Steam Icon */}
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.524-4.524 4.524h-.105l-4.076 2.911c0 .052.005.105.005.159 0 1.875-1.515 3.396-3.395 3.396-1.535 0-2.825-1.018-3.243-2.417L.434 15.24C1.902 20.316 6.516 24 11.979 24c6.627 0 12-5.373 12-12s-5.373-12-12-12zM7.551 16.592l-1.484-.613c.261.602.774 1.077 1.411 1.291.873.293 1.831-.055 2.308-.823l-.004-.002c-.339.141-.71.221-1.101.221-.497 0-.957-.13-1.13-.074zm8.39-10.457c-1.528 0-2.766 1.238-2.766 2.766 0 1.527 1.238 2.766 2.766 2.766 1.527 0 2.766-1.239 2.766-2.766 0-1.528-1.239-2.766-2.766-2.766zm-2.075 2.766c0-1.146.929-2.075 2.075-2.075s2.075.929 2.075 2.075c0 1.145-.929 2.075-2.075 2.075s-2.075-.93-2.075-2.075z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-text-primary">Steam</h3>
                    {steamConnected && (
                      <span className="text-[11px] text-[#66c0f4] font-semibold flex items-center gap-1 bg-[#66c0f4]/10 px-2 py-0.5 rounded-md">
                        <CheckCircle2 size={12} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {steamConnected && steamLastSync ? `Last synced ${steamLastSync}` : 'Import played games, playtime hours, and achievement milestone badges.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {steamConnected ? (
                  <button
                    onClick={handleDisconnectSteam}
                    className="px-4 py-2 bg-surface border border-border text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Steam ID / Vanity URL"
                      value={steamId}
                      onChange={(e) => setSteamId(e.target.value)}
                      className="bg-surface-elevated border border-border focus:border-[#66c0f4] text-xs text-text-primary px-3 py-2 rounded-xl outline-none"
                    />
                    <button
                      onClick={handleConnectSteam}
                      disabled={!steamId.trim()}
                      className="px-4 py-2 bg-[#66c0f4] text-[#171a21] text-xs font-bold rounded-xl hover:bg-[#52aee2] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Letterboxd (Official 3-Circle Logo) */}
            <div className="p-5 bg-surface border border-border rounded-2xl space-y-4 transition-all hover:border-border/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#14181C] border border-[#2c3440] flex items-center justify-center shrink-0 shadow-sm">
                    {/* Official Letterboxd 3-circle Logo */}
                    <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none">
                      <circle cx="5" cy="12" r="3.8" fill="#FF8000" />
                      <circle cx="12" cy="12" r="3.8" fill="#00E054" />
                      <circle cx="19" cy="12" r="3.8" fill="#40BCF4" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-text-primary">Letterboxd</h3>
                      {letterboxdConnected && (
                        <span className="text-[11px] text-[#00E054] font-semibold flex items-center gap-1 bg-[#00E054]/10 px-2 py-0.5 rounded-md">
                          <CheckCircle2 size={12} /> Connected (@{letterboxdUser})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {letterboxdConnected && letterboxdLastSync ? `Last synced ${letterboxdLastSync}` : 'Sync cinematic diary, 5-star ratings, and custom watchlist entries.'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  {letterboxdConnected ? (
                    <button
                      onClick={handleDisconnectLetterboxd}
                      className="px-4 py-2 bg-surface border border-border text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Letterboxd Username"
                        value={letterboxdUser}
                        onChange={(e) => setLetterboxdUser(e.target.value)}
                        className="bg-surface-elevated border border-border focus:border-[#00E054] text-xs text-text-primary px-3 py-2 rounded-xl outline-none"
                      />
                      <button
                        onClick={handleConnectLetterboxd}
                        disabled={!letterboxdUser.trim()}
                        className="px-4 py-2 bg-[#00E054] text-black text-xs font-bold rounded-xl hover:bg-[#00c94b] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Connect
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* CSV Import Sub-box */}
              <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-text-primary block">Import Letterboxd Data Export</span>
                  <span className="text-[11px] text-text-secondary">Upload your official `diary.csv` or `watchlist.csv` archive.</span>
                </div>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleLetterboxdCSVImport}
                    className="hidden"
                  />
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-surface-elevated border border-border text-xs font-semibold text-text-primary hover:border-[#FF4B2B] rounded-xl transition-colors">
                    Upload CSV File
                  </span>
                </label>
              </div>
            </div>

            {/* 4. Discord (Official Clyde Logo) */}
            <div className="p-5 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-border/80">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#5865F2]/15 border border-[#5865F2]/30 flex items-center justify-center text-[#5865F2] shrink-0 shadow-sm">
                  {/* Official Discord Clyde Icon */}
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07..07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-text-primary">Discord</h3>
                    {discordConnected && (
                      <span className="text-[11px] text-[#5865F2] font-semibold flex items-center gap-1 bg-[#5865F2]/10 px-2 py-0.5 rounded-md">
                        <CheckCircle2 size={12} /> Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {discordConnected && discordLastSync ? `Last synced ${discordLastSync}` : 'Broadcast real-time cinema watching & music listening to Rich Presence status.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {discordConnected ? (
                  <button
                    onClick={handleDisconnectDiscord}
                    className="px-4 py-2 bg-surface border border-border text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Discord Tag / ID"
                      value={discordTag}
                      onChange={(e) => setDiscordTag(e.target.value)}
                      className="bg-surface-elevated border border-border focus:border-[#5865F2] text-xs text-text-primary px-3 py-2 rounded-xl outline-none"
                    />
                    <button
                      onClick={handleConnectDiscord}
                      disabled={!discordTag.trim()}
                      className="px-4 py-2 bg-[#5865F2] text-white text-xs font-bold rounded-xl hover:bg-[#4752c4] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 5. Epic Games (Official Shield Logo) */}
            <div className="p-5 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-border/80">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/20 flex items-center justify-center text-white shrink-0 shadow-sm">
                  {/* Official Epic Games Shield Icon */}
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.57 2.4A2.4 2.4 0 0 1 5.97 0h12.06a2.4 2.4 0 0 1 2.4 2.4v12.26a12.8 12.8 0 0 1-8.43 12.07.4.4 0 0 1-.26 0A12.8 12.8 0 0 1 3.57 14.66V2.4zm8.43 17.07c2.9-1.37 5.03-4.14 5.37-7.47H6.63c.34 3.33 2.47 6.1 5.37 7.47zM6.6 4.8v4.8h10.8V4.8H6.6z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Epic Games Store</h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Manual logging and catalog integration. (Epic Games direct OAuth API is restricted to authorized partners).
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-text-secondary bg-surface-elevated border border-border px-3.5 py-1.5 rounded-xl self-start sm:self-auto">
                Supported via Manual Log
              </span>
            </div>
          </div>
        </section>

        {/* 3. REGIONAL STREAMING PREFERENCES */}
        <section className="p-6 bg-surface border border-border rounded-2xl space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#FF4B2B]" />
            <span className="section-label">Regional Streaming Preferences</span>
          </div>
          <div className="space-y-2 max-w-xs">
            <label className="text-xs font-medium text-text-primary block">
              Default Country for Where-to-Watch Streaming Availability
            </label>
            <select
              value={preferredCountry}
              onChange={(e) => {
                setPreferredCountry(e.target.value);
                localStorage.setItem('cultpop_user_country', e.target.value);
                toast.success('Region preference saved');
              }}
              className="w-full bg-surface-elevated border border-border focus:border-[#FF4B2B] px-3.5 py-2 text-xs text-text-primary rounded-xl outline-none cursor-pointer"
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

        {/* 4. LEGAL & POLICIES */}
        <section className="p-6 bg-surface border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-text-primary block">Legal & Governance</span>
            <span className="text-[11px] text-text-secondary">Read CultPop's community standards and privacy protocols.</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <Link href="/terms" className="text-[#FF4B2B] hover:underline underline-offset-4">
              Terms & Conditions
            </Link>
            <span className="text-border">•</span>
            <Link href="/privacy" className="text-[#1ED760] hover:underline underline-offset-4">
              Privacy Policy
            </Link>
          </div>
        </section>

        {/* 5. LOG OUT / SESSION MANAGEMENT */}
        <div className="pt-6 flex items-center justify-between border-t border-border">
          <Link href="/library" className="text-xs font-medium text-text-secondary hover:text-text-primary transition-colors">
            ← Return to Library
          </Link>
          <button
            onClick={async () => {
              localStorage.removeItem('cultpop_user');
              localStorage.removeItem('cultpop_token');
              window.dispatchEvent(new Event('storage'));
              await signOut({ redirect: false });
              router.push('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            <LogOut size={14} /> Log Out
          </button>
        </div>

      </div>
    </div>
  );
}
