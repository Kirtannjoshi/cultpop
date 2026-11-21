'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Image as ImageIcon, Sparkles, RefreshCw, Upload, Check, X, User } from 'lucide-react';
import toast from 'react-hot-toast';

interface ProfileEditModalProps {
  user: {
    username: string;
    avatar?: string;
    bio?: string;
    bannerUrl?: string;
    bannerGradient?: string;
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
];

const BANNER_PRESETS = [
  { id: 'obsidian', label: 'Obsidian Noir', css: 'bg-gradient-to-r from-[#0B0A09] via-[#141210] to-[#241F1A]' },
  { id: 'cinema', label: 'Cinematic Amber', css: 'bg-gradient-to-r from-amber-950/60 via-[#141210] to-[#0B0A09]' },
  { id: 'neon', label: 'Cyber Red', css: 'bg-gradient-to-r from-[#FF4B2B]/25 via-[#8B5CF6]/20 to-[#0B0A09]' },
  { id: 'emerald', label: 'Soundstage Green', css: 'bg-gradient-to-r from-emerald-950/50 via-[#141210] to-[#0B0A09]' },
  { id: 'purple', label: 'Midnight Violet', css: 'bg-gradient-to-r from-purple-950/60 via-[#141210] to-[#0B0A09]' },
  { id: 'slate', label: 'Industrial Slate', css: 'bg-gradient-to-r from-slate-900 via-zinc-900 to-[#0B0A09]' },
];

export function ProfileEditModal({ user, isOpen, onClose, onSave }: ProfileEditModalProps) {
  const [activeTab, setActiveTab] = useState<'avatar' | 'banner' | 'info'>('avatar');
  const [username, setUsername] = useState(user.username || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || '');
  const [bannerUrl, setBannerUrl] = useState(user.bannerUrl || '');
  const [bannerGradient, setBannerGradient] = useState(user.bannerGradient || BANNER_PRESETS[0].css);

  const [selectedStyle, setSelectedStyle] = useState('lorelei');
  const [seedList, setSeedList] = useState<string[]>([
    'apollo', 'zeus', 'artemis', 'orion', 'athena', 'perseus', 'hermes', 'helios', 'selene', 'cassiopeia'
  ]);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll and listen for Escape key when modal is open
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
    const shuffled = randomWords.map(w => `${w}-${Math.floor(Math.random() * 1000)}`);
    setSeedList(shuffled);
  };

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
      avatar: avatarUrl,
      bannerUrl: bannerUrl || undefined,
      bannerGradient: bannerUrl ? undefined : bannerGradient,
    };

    localStorage.setItem('cultpop_user', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    onSave(updated);
    toast.success('Profile updated');
    onClose();
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Centering frame: bottom drawer on mobile (<sm), centered dialog on desktop (sm+) */}
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
        <div
          className="relative w-full max-w-lg transform rounded-t-3xl sm:rounded-2xl bg-[#141210] border-t sm:border border-[#241F1A] text-left shadow-2xl transition-all overflow-hidden flex flex-col max-h-[90vh] animate-slideUp sm:animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-2.5 sm:hidden" />
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#241F1A]">
          <div>
            <h2 className="text-base font-bold text-[#F4EFEA]">Customize Profile</h2>
            <p className="text-xs text-[#9E968B]">Avatars, banner wall, and public details</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#9E968B] hover:text-[#F4EFEA] hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#241F1A] px-6 bg-[#0B0A09]/50">
          <button
            onClick={() => setActiveTab('avatar')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'avatar'
                ? 'border-[#FF4B2B] text-[#FF4B2B]'
                : 'border-transparent text-[#9E968B] hover:text-[#F4EFEA]'
            }`}
          >
            Avatar
          </button>
          <button
            onClick={() => setActiveTab('banner')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'banner'
                ? 'border-[#FF4B2B] text-[#FF4B2B]'
                : 'border-transparent text-[#9E968B] hover:text-[#F4EFEA]'
            }`}
          >
            Banner Wall
          </button>
          <button
            onClick={() => setActiveTab('info')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'info'
                ? 'border-[#FF4B2B] text-[#FF4B2B]'
                : 'border-transparent text-[#9E968B] hover:text-[#F4EFEA]'
            }`}
          >
            Details
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* TAB 1: AVATAR */}
          {activeTab === 'avatar' && (
            <div className="space-y-5">
              {/* Current Preview */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-[#0B0A09] border border-[#241F1A]">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-[#141210] border-2 border-[#FF4B2B] shrink-0">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg font-bold text-[#FF4B2B]">
                      {username[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-[#F4EFEA]">Selected Avatar</h4>
                  <p className="text-[11px] text-[#9E968B] truncate">
                    Pick a free illustrated avatar or upload your photo
                  </p>
                  <button
                    onClick={() => avatarInputRef.current?.click()}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#FF4B2B] hover:underline font-semibold"
                  >
                    <Upload size={12} /> Upload Photo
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
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#9E968B] uppercase tracking-wider">
                    Free Avatar Styles
                  </span>
                  <button
                    onClick={refreshSeeds}
                    className="flex items-center gap-1 text-[11px] text-[#FF4B2B] hover:underline"
                  >
                    <RefreshCw size={11} /> New Options
                  </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                  {DICEBEAR_STYLES.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyle(style.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                        selectedStyle === style.id
                          ? 'bg-[#FF4B2B] text-[#0B0A09] font-bold'
                          : 'bg-[#0B0A09] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                      }`}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Avatar Grid (DiceBear API) */}
              <div className="grid grid-cols-5 gap-2.5">
                {seedList.map((seed) => {
                  const url = `https://api.dicebear.com/7.x/${selectedStyle}/svg?seed=${seed}&backgroundColor=0b0a09,141210`;
                  const isSelected = avatarUrl === url;
                  return (
                    <button
                      key={seed}
                      onClick={() => setAvatarUrl(url)}
                      className={`group relative aspect-square rounded-xl overflow-hidden p-1.5 transition-all ${
                        isSelected
                          ? 'border-2 border-[#FF4B2B] bg-[#FF4B2B]/10 scale-105'
                          : 'border border-[#241F1A] bg-[#0B0A09] hover:border-[#FF4B2B]/50'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={seed} className="w-full h-full object-contain" />
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#FF4B2B] flex items-center justify-center">
                          <Check size={9} className="text-black stroke-[3]" />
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
                <span className="text-xs font-semibold text-[#9E968B]">Live Banner Preview</span>
                <div
                  className={`w-full h-24 rounded-xl overflow-hidden border border-[#241F1A] relative flex items-center justify-center ${
                    !bannerUrl ? bannerGradient : ''
                  }`}
                >
                  {bannerUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                  )}
                  <span className="text-[11px] font-mono text-white/50 backdrop-blur-sm px-2 py-0.5 rounded bg-black/40">
                    {bannerUrl ? 'Custom Image' : 'Preset Gradient'}
                  </span>
                </div>
              </div>

              {/* Upload Custom Banner */}
              <div className="p-3.5 rounded-xl bg-[#0B0A09] border border-[#241F1A] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#F4EFEA]">Custom Wall Photo</h4>
                  <p className="text-[11px] text-[#9E968B]">Upload your personal banner wallpaper</p>
                </div>
                <button
                  onClick={() => bannerInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#141210] hover:bg-[#1E1B17] text-xs font-semibold text-[#F4EFEA] border border-[#241F1A] flex items-center gap-1.5 transition-colors"
                >
                  <Upload size={13} /> Upload Image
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
                <span className="text-xs font-semibold text-[#9E968B] uppercase tracking-wider">
                  Or Pick An Obsidian Theme Wall
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {BANNER_PRESETS.map((preset) => {
                    const isSelected = !bannerUrl && bannerGradient === preset.css;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => {
                          setBannerUrl('');
                          setBannerGradient(preset.css);
                        }}
                        className={`h-16 rounded-xl border p-3 flex items-end transition-all text-left ${preset.css} ${
                          isSelected
                            ? 'border-[#FF4B2B] ring-1 ring-[#FF4B2B]'
                            : 'border-[#241F1A] hover:border-white/30'
                        }`}
                      >
                        <span className="text-xs font-bold text-white drop-shadow-md">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DETAILS */}
          {activeTab === 'info' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#9E968B]">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl px-3.5 py-2 text-xs text-[#F4EFEA] outline-none"
                  placeholder="Your handle"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#9E968B]">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl px-3.5 py-2 text-xs text-[#F4EFEA] outline-none resize-none"
                  placeholder="Tell others what you love watching, listening, or playing..."
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#241F1A] bg-[#0B0A09]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9E968B] hover:text-[#F4EFEA] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-xl text-xs font-bold text-[#0B0A09] bg-[#FF4B2B] hover:bg-[#ff6245] transition-colors shadow-md"
          >
            Save Changes
          </button>
        </div>

      </div>
    </div>
  </div>,
  document.body
);
}

