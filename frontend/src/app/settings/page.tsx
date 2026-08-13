'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession, signIn, signOut } from 'next-auth/react';

export function SocialOAuthLinks() {
  const { data: session } = useSession();
  const [letterboxdUser, setLetterboxdUser] = useState('');
  const [savedLetterboxd, setSavedLetterboxd] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('letterboxd_user');
      if (saved) {
        setSavedLetterboxd(saved);
        setLetterboxdUser(saved);
      }
    }
  }, []);

  const handleConnectLetterboxd = () => {
    if (letterboxdUser.trim()) {
      localStorage.setItem('letterboxd_user', letterboxdUser.trim());
      setSavedLetterboxd(letterboxdUser.trim());
      window.dispatchEvent(new Event('storage'));
    }
  };

  const handleDisconnectLetterboxd = () => {
    localStorage.removeItem('letterboxd_user');
    setSavedLetterboxd('');
    setLetterboxdUser('');
    window.dispatchEvent(new Event('storage'));
  };

  const isGoogleLinked = session?.provider === 'google';
  const isSpotifyLinked = session?.provider === 'spotify';
  const isRedditLinked = session?.provider === 'reddit';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
      {/* Google / YouTube */}
      <div className="flex flex-col gap-2">
        <div className={`w-full py-4 px-4 border rounded-xl flex items-center gap-3 transition-all ${
          isGoogleLinked
            ? 'bg-blue-500/10 border-blue-500/30'
            : 'bg-black/40 border-white/10'
        }`}>
          {/* Google G icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <div className="flex-grow">
            <p className="text-xs font-bold text-white">Google / YouTube</p>
            {isGoogleLinked && session?.user?.email && (
              <p className="text-[10px] text-blue-400 mt-0.5 truncate">{session.user.email}</p>
            )}
          </div>
          {isGoogleLinked ? (
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-green-400">✓ Linked</span>
              <button
                onClick={() => signOut({ callbackUrl: '/settings' })}
                className="text-[9px] text-white/30 hover:text-red-400 transition-colors cursor-pointer"
              >
                Unlink
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn('google', { callbackUrl: '/settings' })}
              className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-white border border-white/20 hover:border-white/50 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              Link
            </button>
          )}
        </div>
        {isGoogleLinked && (
          <p className="text-[9px] text-white/30 px-1">
            ✓ YouTube Music recommendations enabled
          </p>
        )}
      </div>

      {/* Spotify */}
      <div className="flex flex-col gap-2">
        <div className={`w-full py-4 px-4 border rounded-xl flex items-center gap-3 transition-all ${
          isSpotifyLinked
            ? 'bg-[#1DB954]/10 border-[#1DB954]/30'
            : 'bg-black/40 border-white/10'
        }`}>
          {/* Spotify icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0 fill-[#1DB954]">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
          <div className="flex-grow">
            <p className="text-xs font-bold text-white">Spotify</p>
            {isSpotifyLinked && session?.user?.email && (
              <p className="text-[10px] text-[#1DB954] mt-0.5 truncate">{session.user.email}</p>
            )}
          </div>
          {isSpotifyLinked ? (
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-green-400">✓ Linked</span>
              <button
                onClick={() => signOut({ callbackUrl: '/settings' })}
                className="text-[9px] text-white/30 hover:text-red-400 transition-colors cursor-pointer"
              >
                Unlink
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn('spotify', { callbackUrl: '/settings' })}
              className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-[#1DB954] border border-white/20 hover:border-[#1DB954]/50 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              Link
            </button>
          )}
        </div>
        {isSpotifyLinked && (
          <p className="text-[9px] text-white/30 px-1">
            ✓ Personalized recommendations from your top artists enabled
          </p>
        )}
      </div>

      {/* Reddit */}
      <div className="flex flex-col gap-2">
        <div className={`w-full py-4 px-4 border rounded-xl flex items-center gap-3 transition-all ${
          isRedditLinked
            ? 'bg-[#FF4500]/10 border-[#FF4500]/30'
            : 'bg-black/40 border-white/10'
        }`}>
          {/* Reddit icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0 fill-[#FF4500]">
            <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249c0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249c0-.688-.561-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .466c.843.84 2.4.912 2.98.912.579 0 2.168-.092 2.979-.912a.324.324 0 0 0 0-.466.33.33 0 0 0-.466 0c-.463.46-1.563.593-2.513.593-.95 0-2.022-.113-2.515-.593a.322.322 0 0 0-.234-.094z" />
          </svg>
          <div className="flex-grow">
            <p className="text-xs font-bold text-white">Reddit</p>
            {isRedditLinked && session?.user?.name && (
              <p className="text-[10px] text-[#FF4500] mt-0.5 truncate">{session.user.name}</p>
            )}
          </div>
          {isRedditLinked ? (
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-green-400">✓ Linked</span>
              <button
                onClick={() => signOut({ callbackUrl: '/settings' })}
                className="text-[9px] text-white/30 hover:text-red-400 transition-colors cursor-pointer"
              >
                Unlink
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn('reddit', { callbackUrl: '/settings' })}
              className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-[#FF4500] border border-white/20 hover:border-[#FF4500]/50 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              Link
            </button>
          )}
        </div>
        {isRedditLinked && (
          <p className="text-[9px] text-white/30 px-1">
            ✓ Import Reddit watch discussions enabled
          </p>
        )}
      </div>

      {/* Letterboxd Custom Link */}
      <div className="flex flex-col gap-2">
        <div className={`w-full py-4 px-4 border rounded-xl flex items-center gap-3 transition-all ${
          savedLetterboxd
            ? 'bg-[#00E054]/10 border-[#00E054]/30'
            : 'bg-black/40 border-white/10'
        }`}>
          <div className="flex-grow flex flex-col gap-1.5">
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              🎬 Letterboxd
            </p>
            {savedLetterboxd ? (
              <p className="text-[10px] text-[#00E054] truncate font-medium">✓ Connected as {savedLetterboxd}</p>
            ) : (
              <input
                type="text"
                placeholder="your username"
                value={letterboxdUser}
                onChange={(e) => setLetterboxdUser(e.target.value)}
                className="w-full bg-black/60 border border-white/10 focus:border-[#00E054]/50 px-2.5 py-1.5 text-[10px] text-white placeholder-white/20 outline-none transition-colors rounded"
              />
            )}
          </div>
          {savedLetterboxd ? (
            <button
              onClick={handleDisconnectLetterboxd}
              className="text-[9px] text-white/30 hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap px-1"
            >
              Disconnect
            </button>
          ) : (
            <button
              onClick={handleConnectLetterboxd}
              disabled={!letterboxdUser.trim()}
              className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-[#00E054] border border-white/20 hover:border-[#00E054]/50 px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Connect
            </button>
          )}
        </div>
        {savedLetterboxd && (
          <p className="text-[9px] text-white/30 px-1">
            ✓ Public diary RSS sync enabled
          </p>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [preferredCountry, setPreferredCountry] = useState('US');
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    twitter: '',
    facebook: '',
  });
  const [socialSaved, setSocialSaved] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      router.push('/');
      return;
    }

    const savedCountry = localStorage.getItem('cultpop_user_country');
    if (savedCountry) {
      setPreferredCountry(savedCountry);
    }

    const savedSocials = localStorage.getItem('cultpop_social_links');
    if (savedSocials) {
      try {
        setSocialLinks(JSON.parse(savedSocials));
      } catch (err) {
        console.error("Failed to parse social links from local storage", err);
      }
    }
  }, [router]);

  const handleSave = () => {
    localStorage.setItem('cultpop_user_country', preferredCountry);
    localStorage.setItem('cultpop_social_links', JSON.stringify(socialLinks));
    window.dispatchEvent(new Event('storage'));
    setSocialSaved(true);
    setTimeout(() => setSocialSaved(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#111111] text-white pb-20">
      {/* Header */}
      <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-black tracking-tight">Account Preferences</h1>
          <p className="text-sm text-gray-400 mt-1">Configure your default region, linked social handles, and read about CultPop</p>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="max-w-4xl mx-auto px-6 mt-12 space-y-12 animate-fadeIn">
        
        {/* Preference Form Section */}
        <div className="bg-[#181818] border border-white/5 rounded-xl p-6 space-y-6 shadow-xl">
          <h2 className="text-sm font-bold text-[#E8FF00] uppercase tracking-wider border-b border-white/5 pb-2">Preferences & Region</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Preferred Region / Country Setting */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">Default Region</label>
              <select
                value={preferredCountry}
                onChange={(e) => setPreferredCountry(e.target.value)}
                className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2.5 text-xs text-white outline-none transition-colors rounded cursor-pointer"
              >
                <option value="IN" className="bg-[#181818] text-white">🇮🇳 India</option>
                <option value="US" className="bg-[#181818] text-white">🇺🇸 United States</option>
                <option value="GB" className="bg-[#181818] text-white">🇬🇧 United Kingdom</option>
                <option value="CA" className="bg-[#181818] text-white">🇨🇦 Canada</option>
                <option value="AU" className="bg-[#181818] text-white">🇦🇺 Australia</option>
                <option value="DE" className="bg-[#181818] text-white">🇩🇪 Germany</option>
                <option value="FR" className="bg-[#181818] text-white">🇫🇷 France</option>
                <option value="ES" className="bg-[#181818] text-white">🇪🇸 Spain</option>
                <option value="IT" className="bg-[#181818] text-white">🇮🇹 Italy</option>
                <option value="BR" className="bg-[#181818] text-white">🇧🇷 Brazil</option>
                <option value="JP" className="bg-[#181818] text-white">🇯🇵 Japan</option>
              </select>
              <p className="text-[10px] text-gray-500">Sets your preferred streaming & ticketing country globally</p>
            </div>
          </div>
        </div>

        {/* Linked Accounts Section */}
        <div className="bg-[#181818] border border-white/5 rounded-xl p-6 space-y-6 shadow-xl">
          <h2 className="text-sm font-bold text-[#E8FF00] uppercase tracking-wider border-b border-white/5 pb-2">Link Your Accounts</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Instagram */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">📸 Instagram</label>
              <input
                type="text"
                placeholder="your_handle"
                value={socialLinks.instagram}
                onChange={(e) => setSocialLinks(prev => ({ ...prev, instagram: e.target.value }))}
                className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-colors rounded"
              />
            </div>

            {/* X / Twitter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">𝕏 X / Twitter</label>
              <input
                type="text"
                placeholder="your_handle"
                value={socialLinks.twitter}
                onChange={(e) => setSocialLinks(prev => ({ ...prev, twitter: e.target.value }))}
                className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-colors rounded"
              />
            </div>

            {/* Facebook */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">👤 Facebook</label>
              <input
                type="text"
                placeholder="your.page"
                value={socialLinks.facebook}
                onChange={(e) => setSocialLinks(prev => ({ ...prev, facebook: e.target.value }))}
                className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-colors rounded"
              />
            </div>
          </div>
        </div>

        {/* OAuth Post-Registration Link Section */}
        <div className="bg-[#181818] border border-white/5 rounded-xl p-6 space-y-6 shadow-xl">
          <h2 className="text-sm font-bold text-[#E8FF00] uppercase tracking-wider border-b border-white/5 pb-2">Link OAuth Accounts</h2>
          <p className="text-xs text-gray-400">Link multiple OAuth login providers to your single CultPop account:</p>
          <SocialOAuthLinks />
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between bg-[#181818] border border-white/5 rounded-xl p-4 shadow-xl">
          <Link href="/library" className="text-xs font-bold text-gray-400 hover:text-white transition-colors flex items-center gap-1">
            ← Back to Library
          </Link>
          <button
            onClick={handleSave}
            className="px-6 py-2.5 bg-[#E8FF00] text-black font-bold text-sm uppercase tracking-wider rounded hover:bg-[#E8FF00]/90 transition-colors cursor-pointer"
          >
            {socialSaved ? '✓ Saved!' : 'Save Settings'}
          </button>
        </div>

        {/* Account Settings / Session Actions */}
        <div className="bg-[#181818] border border-red-500/10 rounded-xl p-6 space-y-4 shadow-xl">
          <h2 className="text-sm font-bold text-red-500 uppercase tracking-wider border-b border-white/5 pb-2">Account Actions</h2>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-white">Log Out Session</h3>
              <p className="text-[10px] text-gray-500 mt-0.5">Disconnects your device from CultPop server.</p>
            </div>
            <button
              onClick={async () => {
                localStorage.removeItem('cultpop_user');
                localStorage.removeItem('cultpop_token');
                window.dispatchEvent(new Event('storage'));
                await signOut({ redirect: false });
                router.push('/');
              }}
              className="px-5 py-2.5 bg-red-600/10 hover:bg-red-600 border border-red-500/20 text-red-400 hover:text-white font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
            >
              Log Out
            </button>
          </div>
        </div>

        {/* About CultPop & Credits Card */}
        <div className="bg-[#181818] border border-white/5 rounded-xl p-6 space-y-6 shadow-xl">
          <h2 className="text-sm font-bold text-[#E8FF00] uppercase tracking-wider border-b border-white/5 pb-2">About CultPop & Credits</h2>
          
          <div className="space-y-4">
            <p className="text-xs text-gray-400 leading-relaxed">
              CultPop is a next-generation personal movie tracker, watch aggregator, and media catalog. Designed for absolute cinema curators and film enthusiasts, it provides a seamless, premium interface to maintain your watchlist, log your diary history, and review what you watch.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-black/20 border border-white/5 p-4 rounded text-[11px] space-y-1">
                <span className="font-bold text-white block">The Movie Database (TMDB)</span>
                <span className="text-gray-500 block leading-relaxed">
                  Provides metadata, posters, backdrops, actor biographies, and discovery info. CultPop uses TMDB API but is not certified by TMDB.
                </span>
              </div>
              <div className="bg-black/20 border border-white/5 p-4 rounded text-[11px] space-y-1">
                <span className="font-bold text-white block">Open Movie Database (OMDB)</span>
                <span className="text-gray-500 block leading-relaxed">
                  Powers Supplemental scores, IMDb ratings, and movie database details.
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
