'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export function SocialOAuthLinks() {
  const handleLinkOAuth = (provider: string) => {
    alert(`Linking OAuth session with ${provider}... (Redirects will trigger on production deploy)`);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
      <button
        onClick={() => handleLinkOAuth('Google')}
        className="w-full py-3 bg-black/40 hover:bg-[#222222] border border-white/10 text-white font-bold text-xs uppercase tracking-widest rounded transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-sm font-black">G</span> Continue with Google
      </button>
      <button
        onClick={() => handleLinkOAuth('Reddit')}
        className="w-full py-3 bg-black/40 hover:bg-[#222222] border border-white/10 text-white font-bold text-xs uppercase tracking-widest rounded transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-sm font-black">R</span> Continue with Reddit
      </button>
      <button
        onClick={() => handleLinkOAuth('X')}
        className="w-full py-3 bg-black/40 hover:bg-[#222222] border border-white/10 text-white font-bold text-xs uppercase tracking-widest rounded transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-sm font-black">𝕏</span> Continue with X
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [preferredCountry, setPreferredCountry] = useState('US');
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    twitter: '',
    reddit: '',
    letterboxd: '',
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

            {/* Reddit */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">🤖 Reddit</label>
              <input
                type="text"
                placeholder="u/your_username"
                value={socialLinks.reddit}
                onChange={(e) => setSocialLinks(prev => ({ ...prev, reddit: e.target.value }))}
                className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-colors rounded"
              />
            </div>

            {/* Letterboxd */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-300 block">🎬 Letterboxd</label>
              <input
                type="text"
                placeholder="your_username"
                value={socialLinks.letterboxd}
                onChange={(e) => setSocialLinks(prev => ({ ...prev, letterboxd: e.target.value }))}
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
              onClick={() => {
                localStorage.removeItem('cultpop_user');
                localStorage.removeItem('cultpop_token');
                window.dispatchEvent(new Event('storage'));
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
