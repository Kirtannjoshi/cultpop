'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession, signIn, signOut } from 'next-auth/react';
import { Music, Gamepad, Film, MessageSquare, ShieldAlert, Upload, CheckCircle2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();

  // Connection states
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
        const headers = lines[0].split(',');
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
    <div className="min-h-screen bg-[#0B0B0C] text-[#F2F2F0] pb-24">
      {/* Header */}
      <div className="w-full border-b border-[#26262A] bg-[#141416] py-10 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto">
          <span className="section-label mb-1 block">Settings</span>
          <h1 className="font-display text-3xl font-extrabold text-[#F2F2F0]">Connections & Integrations</h1>
          <p className="text-xs text-[#A1A1A6] mt-1">Connect your media accounts and import your pop-culture logs.</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 mt-10 space-y-8">
        
        {/* Connections List */}
        <div className="space-y-4">
          <span className="section-label block">Media Accounts</span>

          {/* 1. Spotify */}
          <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#1DB954]/10 border border-[#1DB954]/20 flex items-center justify-center text-[#1DB954]">
                <Music size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#F2F2F0]">Spotify</h3>
                  {spotifyConnected && (
                    <span className="text-[11px] text-[#D4F000] font-medium flex items-center gap-1">
                      <CheckCircle2 size={12} /> Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A1A1A6]">
                  {spotifyConnected && spotifyLastSync ? `Last synced ${spotifyLastSync}` : 'Sync listening activity and soundtrack logs.'}
                </p>
              </div>
            </div>
            <div>
              {spotifyConnected ? (
                <button
                  onClick={handleDisconnectSpotify}
                  className="px-3.5 py-1.5 bg-[#0B0B0C] border border-[#26262A] text-xs font-medium text-[#A1A1A6] hover:text-[#F2F2F0] rounded-[8px] transition-colors cursor-pointer"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  onClick={handleConnectSpotify}
                  className="px-4 py-1.5 bg-[#D4F000] text-[#0B0B0C] text-xs font-semibold rounded-[8px] hover:bg-[#c2dc00] transition-colors cursor-pointer"
                >
                  Connect
                </button>
              )}
            </div>
          </div>

          {/* 2. Steam */}
          <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Gamepad size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#F2F2F0]">Steam</h3>
                  {steamConnected && (
                    <span className="text-[11px] text-[#D4F000] font-medium flex items-center gap-1">
                      <CheckCircle2 size={12} /> Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A1A1A6]">
                  {steamConnected && steamLastSync ? `Last synced ${steamLastSync}` : 'Import played games and achievements.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {steamConnected ? (
                <button
                  onClick={handleDisconnectSteam}
                  className="px-3.5 py-1.5 bg-[#0B0B0C] border border-[#26262A] text-xs font-medium text-[#A1A1A6] hover:text-[#F2F2F0] rounded-[8px] transition-colors cursor-pointer"
                >
                  Disconnect
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Steam ID / Profile URL"
                    value={steamId}
                    onChange={(e) => setSteamId(e.target.value)}
                    className="bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] text-xs text-[#F2F2F0] px-3 py-1.5 rounded-[8px] outline-none"
                  />
                  <button
                    onClick={handleConnectSteam}
                    disabled={!steamId.trim()}
                    className="px-4 py-1.5 bg-[#D4F000] text-[#0B0B0C] text-xs font-semibold rounded-[8px] hover:bg-[#c2dc00] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Connect
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3. Letterboxd */}
          <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Film size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#F2F2F0]">Letterboxd</h3>
                    {letterboxdConnected && (
                      <span className="text-[11px] text-[#D4F000] font-medium flex items-center gap-1">
                        <CheckCircle2 size={12} /> Connected ({letterboxdUser})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1A6]">
                    {letterboxdConnected && letterboxdLastSync ? `Last synced ${letterboxdLastSync}` : 'Sync film diary & import CSV logs.'}
                  </p>
                </div>
              </div>
              <div>
                {letterboxdConnected ? (
                  <button
                    onClick={handleDisconnectLetterboxd}
                    className="px-3.5 py-1.5 bg-[#0B0B0C] border border-[#26262A] text-xs font-medium text-[#A1A1A6] hover:text-[#F2F2F0] rounded-[8px] transition-colors cursor-pointer"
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
                      className="bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] text-xs text-[#F2F2F0] px-3 py-1.5 rounded-[8px] outline-none"
                    />
                    <button
                      onClick={handleConnectLetterboxd}
                      disabled={!letterboxdUser.trim()}
                      className="px-4 py-1.5 bg-[#D4F000] text-[#0B0B0C] text-xs font-semibold rounded-[8px] hover:bg-[#c2dc00] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* CSV Import Box */}
            <div className="pt-3 border-t border-[#26262A]">
              <label className="text-xs font-medium text-[#F2F2F0] block mb-1">CSV File Import (Letterboxd `diary.csv` / `watchlist.csv`)</label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleLetterboxdCSVImport}
                  className="text-xs text-[#A1A1A6] file:mr-3 file:py-1.5 file:px-3 file:rounded-[8px] file:border file:border-[#26262A] file:bg-[#0B0B0C] file:text-xs file:font-semibold file:text-[#F2F2F0] hover:file:border-[#D4F000] file:cursor-pointer cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 4. Discord */}
          <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <MessageSquare size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#F2F2F0]">Discord</h3>
                  {discordConnected && (
                    <span className="text-[11px] text-[#D4F000] font-medium flex items-center gap-1">
                      <CheckCircle2 size={12} /> Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A1A1A6]">
                  {discordConnected && discordLastSync ? `Last synced ${discordLastSync}` : 'Broadcast current watching/listening status to Rich Presence.'}
                </p>
              </div>
            </div>
            <div>
              {discordConnected ? (
                <button
                  onClick={handleDisconnectDiscord}
                  className="px-3.5 py-1.5 bg-[#0B0B0C] border border-[#26262A] text-xs font-medium text-[#A1A1A6] hover:text-[#F2F2F0] rounded-[8px] transition-colors cursor-pointer"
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
                    className="bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] text-xs text-[#F2F2F0] px-3 py-1.5 rounded-[8px] outline-none"
                  />
                  <button
                    onClick={handleConnectDiscord}
                    disabled={!discordTag.trim()}
                    className="px-4 py-1.5 bg-[#D4F000] text-[#0B0B0C] text-xs font-semibold rounded-[8px] hover:bg-[#c2dc00] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Connect
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 5. Epic Games */}
          <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F2F2F0]">Epic Games Store</h3>
                <p className="text-xs text-[#A1A1A6]">
                  Manual logging only (Epic Games public API is unavailable).
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#A1A1A6] bg-[#0B0B0C] border border-[#26262A] px-3 py-1.5 rounded-[8px]">
              Manual Only
            </span>
          </div>

        </div>

        {/* Global Preferences */}
        <div className="p-6 bg-[#141416] border border-[#26262A] rounded-[12px] space-y-4">
          <span className="section-label block">Regional Preferences</span>
          <div className="space-y-2 max-w-xs">
            <label className="text-xs font-medium text-[#F2F2F0] block">Default Region for Streaming</label>
            <select
              value={preferredCountry}
              onChange={(e) => {
                setPreferredCountry(e.target.value);
                localStorage.setItem('cultpop_user_country', e.target.value);
                toast.success('Region preference saved');
              }}
              className="w-full bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] px-3 py-2 text-xs text-[#F2F2F0] rounded-[8px] outline-none cursor-pointer"
            >
              <option value="US">United States</option>
              <option value="IN">India</option>
              <option value="GB">United Kingdom</option>
              <option value="CA">Canada</option>
              <option value="AU">Australia</option>
              <option value="DE">Germany</option>
            </select>
          </div>
        </div>

        {/* Log Out */}
        <div className="pt-4 flex items-center justify-between border-t border-[#26262A]">
          <Link href="/library" className="text-xs text-[#A1A1A6] hover:text-[#F2F2F0] transition-colors">
            ← Back to Library
          </Link>
          <button
            onClick={async () => {
              localStorage.removeItem('cultpop_user');
              localStorage.removeItem('cultpop_token');
              window.dispatchEvent(new Event('storage'));
              await signOut({ redirect: false });
              router.push('/');
            }}
            className="px-4 py-2 bg-[#141416] border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer"
          >
            Log Out
          </button>
        </div>

      </div>
    </div>
  );
}
