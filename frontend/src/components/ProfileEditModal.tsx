'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, Upload, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  PROFILE_BG_PATTERNS,
  ProfileBgPattern,
  getProfilePatternDataUri,
  generateFallbackAvatarSvg,
} from '@/lib/utils/profilePatterns';
import { useTheme } from '@/components/ThemeProvider';

interface ProfileEditModalProps {
  user: {
    username: string;
    avatar?: string;
    bio?: string;
    socialLinks?: {
      instagram?: string;
      twitter?: string;
      letterboxd?: string;
      spotify?: string;
      website?: string;
    };
    bannerUrl?: string;
    bannerGradient?: string;
    profileBgPattern?: ProfileBgPattern;
    profileBgOpacity?: number;
    role?: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedUser: any) => void;
}

const DICEBEAR_STYLES = [
  { id: 'lorelei', label: 'Illustrated' },
  { id: 'notionists', label: 'Editorial' },
  { id: 'bottts', label: 'Robots' },
  { id: 'micah', label: 'Minimalist' },
  { id: 'avataaars', label: 'Classic' },
  { id: 'thumbs', label: 'Abstract' },
];

const BANNER_PRESETS = [
  { id: 'obsidian', label: 'Midnight Auditorium', css: 'bg-gradient-to-r from-[#12110f] via-[#1c1a18] to-[#262421]' },
  { id: 'cinema', label: 'Golden Hour', css: 'bg-gradient-to-r from-[#451a03] via-[#78350f] to-[#1c1917]' },
  { id: 'ember', label: 'Ember Horizon', css: 'bg-gradient-to-r from-[#7f1d1d] via-[#9a3412] to-[#1c1a18]' },
  { id: 'emerald', label: 'Soundstage Emerald', css: 'bg-gradient-to-r from-[#064e3b] via-[#115e59] to-[#0f172a]' },
  { id: 'indigo', label: 'Indigo Skyline', css: 'bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#0f172a]' },
  { id: 'crimson', label: 'Velvet Curtain', css: 'bg-gradient-to-r from-[#4c0519] via-[#881337] to-[#1f1215]' },
  { id: 'dusk', label: 'Twilight Dusk', css: 'bg-gradient-to-r from-[#2e1065] via-[#4c1d95] to-[#14111a]' },
  { id: 'paper', label: 'Warm Paper', css: 'bg-gradient-to-r from-[#e5dfd3] via-[#f7f4ee] to-[#dcd4c6]' },
];

export function ProfileEditModal({ user, isOpen, onClose, onSave }: ProfileEditModalProps) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';

  const [activeTab, setActiveTab] = useState<'avatar' | 'banner' | 'background' | 'info'>('avatar');
  const [username, setUsername] = useState(user.username || '');
  const [bio, setBio] = useState(user.bio || '');
  const [socialLinks, setSocialLinks] = useState({
    instagram: user.socialLinks?.instagram || '',
    twitter: user.socialLinks?.twitter || '',
    letterboxd: user.socialLinks?.letterboxd || '',
    spotify: user.socialLinks?.spotify || '',
    website: user.socialLinks?.website || '',
  });
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || '');
  const [bannerUrl, setBannerUrl] = useState(user.bannerUrl || '');
  const [bannerGradient, setBannerGradient] = useState(user.bannerGradient || BANNER_PRESETS[0].css);
  const [bgPattern, setBgPattern] = useState<ProfileBgPattern>(user.profileBgPattern || 'none');
  const [bgOpacity, setBgOpacity] = useState<number>(
    typeof user.profileBgOpacity === 'number' ? user.profileBgOpacity : 0.06
  );

  const [selectedStyle, setSelectedStyle] = useState('lorelei');
  const [seedList, setSeedList] = useState<string[]>([
    'apollo', 'zeus', 'artemis', 'orion', 'athena', 'perseus', 'hermes', 'helios', 'selene', 'cassiopeia',
  ]);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const refreshSeeds = () => {
    const randomWords = ['aura', 'pulse', 'echo', 'drift', 'vortex', 'sol', 'luna', 'prism', 'flux', 'zenith'];
    const shuffled = randomWords.map((w) => `${w}-${Math.floor(Math.random() * 1000)}`);
    setSeedList(shuffled);
    setFailedAvatars({});
  };

  const getDiceBearUrl = (style: string, seed: string) =>
    `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&radius=50`;

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height *= maxDim / width;
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width *= maxDim / height;
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        setAvatarUrl(compressed);
        toast.success('Custom avatar uploaded');
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      toast.error('Banner image must be under 3MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;

        if (width > maxDim) {
          height *= maxDim / width;
          width = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        setBannerUrl(compressed);
        toast.success('Custom banner uploaded');
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!username.trim()) {
      toast.error('Username cannot be empty');
      return;
    }

    const updated = {
      ...user,
      username: username.trim(),
      bio: bio.trim(),
      socialLinks,
      avatar: avatarUrl,
      bannerUrl: bannerUrl || undefined,
      bannerGradient: bannerUrl ? undefined : bannerGradient,
      profileBgPattern: bgPattern,
      profileBgOpacity: bgOpacity,
    };

    localStorage.setItem('cultpop_user', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    onSave(updated);
    fetch('/api/user/sync-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'updateProfile',
        profile: {
          username: updated.username,
          bio: updated.bio,
          socialLinks: updated.socialLinks,
          avatar: updated.avatar,
          bannerUrl: updated.bannerUrl || '',
          bannerGradient: updated.bannerGradient || '',
          profileBgPattern: updated.profileBgPattern,
          profileBgOpacity: updated.profileBgOpacity,
        },
      }),
    }).catch(() => {});
    toast.success('Profile updated');
    onClose();
  };

  if (!isOpen || !mounted) return null;

  const previewPatternUri = getProfilePatternDataUri(bgPattern, isLight);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Centering frame */}
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
        <div
          className="relative w-full max-w-lg transform rounded-t-[20px] sm:rounded-[16px] bg-[var(--surface)] border-t sm:border border-[var(--border)] text-left shadow-xl overflow-hidden flex flex-col max-h-[90vh] animate-slideUp sm:animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto mt-2.5 sm:hidden" />

          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-base font-medium text-[var(--text-primary)] font-display">Customize profile</h2>
              <p className="text-xs text-[var(--text-secondary)]">Avatar, banner wall, background, and details</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors duration-150 cursor-pointer"
              aria-label="Close"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-[var(--border-subtle)] px-4 sm:px-6 bg-[var(--background)] overflow-x-auto scrollbar-hide">
            {[
              { id: 'avatar', label: 'Avatar' },
              { id: 'banner', label: 'Banner' },
              { id: 'background', label: 'Background' },
              { id: 'info', label: 'Details' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2.5 px-3.5 text-xs font-medium border-b-2 transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
            {/* TAB 1: AVATAR */}
            {activeTab === 'avatar' && (
              <div className="space-y-5">
                {/* Current Preview */}
                <div className="flex items-center gap-4 p-3.5 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)]">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-[var(--surface-elevated)] border-2 border-[var(--accent)] shrink-0">
                    {avatarUrl && (avatarUrl.startsWith('http') || avatarUrl.startsWith('data:')) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarUrl}
                        alt="Avatar preview"
                        className="w-full h-full object-cover"
                        onError={() => setAvatarUrl(generateFallbackAvatarSvg(username || 'C'))}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg font-medium text-[var(--accent)]">
                        {username[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-medium text-[var(--text-primary)]">Selected avatar</h4>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      Pick an illustrated avatar or upload your own photo
                    </p>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline font-medium cursor-pointer"
                    >
                      <Upload size={12} strokeWidth={1.5} />
                      <span>Upload photo</span>
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Style Switcher */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Avatar styles
                    </span>
                    <button
                      type="button"
                      onClick={refreshSeeds}
                      className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <RefreshCw size={12} strokeWidth={1.5} />
                      <span>New options</span>
                    </button>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                    {DICEBEAR_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setSelectedStyle(style.id)}
                        className={`h-8 px-3 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                          selectedStyle === style.id
                            ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                            : 'bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {style.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Avatar Grid (Open Avatar API with reliable fallback) */}
                <div className="grid grid-cols-5 gap-2.5">
                  {seedList.map((seed) => {
                    const primaryUrl = getDiceBearUrl(selectedStyle, seed);
                    const fallbackUrl = generateFallbackAvatarSvg(`${selectedStyle}-${seed}`);
                    const key = `${selectedStyle}-${seed}`;
                    const displayUrl = failedAvatars[key] ? fallbackUrl : primaryUrl;
                    const isSelected = avatarUrl === displayUrl || avatarUrl === primaryUrl;

                    return (
                      <button
                        key={seed}
                        type="button"
                        onClick={() => setAvatarUrl(displayUrl)}
                        className={`group relative aspect-square rounded-[10px] overflow-hidden p-1.5 transition-[border-color,background-color] duration-150 cursor-pointer ${
                          isSelected
                            ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border border-[var(--border-subtle)] bg-[var(--background)] hover:border-[var(--border)]'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={displayUrl}
                          alt={seed}
                          loading="lazy"
                          onError={() => {
                            if (!failedAvatars[key]) {
                              setFailedAvatars((prev) => ({ ...prev, [key]: true }));
                            }
                          }}
                          className="w-full h-full object-contain rounded-full"
                        />
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
                            <Check size={10} strokeWidth={2.5} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: BANNER WALL */}
            {activeTab === 'banner' && (
              <div className="space-y-5">
                {/* Banner Preview */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">Live banner preview</span>
                  <div
                    className={`w-full h-24 rounded-[12px] overflow-hidden border border-[var(--border-subtle)] relative flex items-center justify-center ${
                      !bannerUrl ? bannerGradient : ''
                    }`}
                  >
                    {bannerUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={bannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                    )}
                    <span className="text-xs font-medium text-white px-2.5 py-1 rounded-[6px] bg-black/50 backdrop-blur-sm">
                      {bannerUrl ? 'Custom image' : 'Preset banner'}
                    </span>
                  </div>
                </div>

                {/* Upload Custom Banner */}
                <div className="p-3.5 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-medium text-[var(--text-primary)]">Custom banner image</h4>
                    <p className="text-xs text-[var(--text-muted)]">Upload a landscape image (max 3MB)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => bannerInputRef.current?.click()}
                    className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] hover:bg-[var(--surface)] text-xs font-medium text-[var(--text-primary)] border border-[var(--border)] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0"
                  >
                    <Upload size={14} strokeWidth={1.5} />
                    <span>Upload</span>
                  </button>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBannerFileUpload}
                    className="hidden"
                  />
                </div>

                {/* Presets */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">
                    Curated banners
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {BANNER_PRESETS.map((preset) => {
                      const isSelected = !bannerUrl && bannerGradient === preset.css;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setBannerUrl('');
                            setBannerGradient(preset.css);
                          }}
                          className={`h-14 rounded-[10px] border p-2.5 flex items-end transition-[border-color] duration-150 text-left cursor-pointer ${preset.css} ${
                            isSelected
                              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--border-subtle)] hover:border-[var(--border)]'
                          }`}
                        >
                          <span className={`text-xs font-medium ${preset.id === 'paper' ? 'text-[#1f1b16]' : 'text-white'}`}>
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: BACKGROUND PATTERNS (WhatsApp-style) */}
            {activeTab === 'background' && (
              <div className="space-y-5">
                {/* Live Background Preview */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">
                    Profile background preview
                  </span>
                  <div className="relative h-28 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] overflow-hidden p-4 flex items-center justify-center">
                    {previewPatternUri && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundImage: previewPatternUri,
                          opacity: bgOpacity,
                        }}
                      />
                    )}
                    <div className="relative z-10 px-4 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                      Sample profile card stays crisp and readable
                    </div>
                  </div>
                </div>

                {/* Pattern Picker */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">
                    Pattern style
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PROFILE_BG_PATTERNS.map((pat) => {
                      const isSelected = bgPattern === pat.id;
                      const thumbUri = getProfilePatternDataUri(pat.id, isLight);
                      return (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => setBgPattern(pat.id)}
                          className={`relative p-3 rounded-[10px] border text-left transition-[border-color,background-color] duration-150 cursor-pointer overflow-hidden ${
                            isSelected
                              ? 'bg-[var(--surface-elevated)] border-[var(--accent)]'
                              : 'bg-[var(--background)] border-[var(--border-subtle)] hover:border-[var(--border)]'
                          }`}
                        >
                          {thumbUri && (
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{ backgroundImage: thumbUri, opacity: 0.12 }}
                            />
                          )}
                          <div className="relative z-10">
                            <span className="text-xs font-medium text-[var(--text-primary)] block">
                              {pat.label}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">
                              {pat.desc}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Opacity Slider */}
                {bgPattern !== 'none' && (
                  <div className="p-3.5 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">Pattern opacity</span>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {Math.round(bgOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.03}
                      max={0.18}
                      step={0.01}
                      value={bgOpacity}
                      onChange={(e) => setBgOpacity(parseFloat(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: DETAILS */}
            {activeTab === 'info' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)] block">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full h-10 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3.5 text-sm text-[var(--text-primary)] outline-none"
                    placeholder="Your handle"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)] block">Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] p-3 text-sm text-[var(--text-primary)] outline-none resize-none"
                    placeholder="Tell others what you love watching, listening, or playing..."
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  <label className="text-xs font-medium text-[var(--text-secondary)] block">Social links</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={socialLinks.instagram}
                      onChange={(e) => setSocialLinks((s) => ({ ...s, instagram: e.target.value }))}
                      placeholder="Instagram handle or URL"
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                    />
                    <input
                      type="text"
                      value={socialLinks.twitter}
                      onChange={(e) => setSocialLinks((s) => ({ ...s, twitter: e.target.value }))}
                      placeholder="X / Twitter handle or URL"
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                    />
                    <input
                      type="text"
                      value={socialLinks.letterboxd}
                      onChange={(e) => setSocialLinks((s) => ({ ...s, letterboxd: e.target.value }))}
                      placeholder="Letterboxd handle"
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                    />
                    <input
                      type="text"
                      value={socialLinks.spotify}
                      onChange={(e) => setSocialLinks((s) => ({ ...s, spotify: e.target.value }))}
                      placeholder="Spotify profile URL"
                      className="h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={socialLinks.website}
                    onChange={(e) => setSocialLinks((s) => ({ ...s, website: e.target.value }))}
                    placeholder="Personal website (https://...)"
                    className="w-full h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--background)]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[8px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-5 rounded-[8px] text-xs font-medium text-[var(--accent-foreground)] bg-[var(--accent)] hover:bg-[var(--primary-hover)] transition-colors duration-150 cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
