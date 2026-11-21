'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Film,
  Disc,
  Gamepad2,
  BookOpen,
  Star,
  Play,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Bookmark
} from 'lucide-react';

export interface FeaturedHeroItem {
  id: string | number;
  type: 'movie' | 'music' | 'game' | 'book';
  title: string;
  creator: string;
  overview?: string;
  year?: string | number;
  rating?: string | number;
  coverImage: string;
  backdropImage?: string;
  href: string;
  primaryCta: string;
  accentColor: string;
  tag: string;
}

interface HeroSpotlightProps {
  items: FeaturedHeroItem[];
  onPlayAudio?: (url: string, title: string, artist: string, artwork: string) => void;
}

export function HeroSpotlight({ items }: HeroSpotlightProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);

  const total = items.length;

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Auto-cycle every 6.5 seconds (pauses on hover)
  useEffect(() => {
    if (total <= 1 || isPaused) return;
    autoPlayRef.current = setInterval(() => {
      nextSlide();
    }, 6500);

    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [total, isPaused, nextSlide]);

  if (!items || items.length === 0) return null;

  const currentItem = items[currentIndex];

  // Touch Swipe Handlers for Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;

    // Minimum swipe threshold 45px
    if (diff > 45) {
      nextSlide();
    } else if (diff < -45) {
      prevSlide();
    }
    setTouchStartX(null);
  };

  const MediumIcon =
    currentItem.type === 'movie'
      ? Film
      : currentItem.type === 'music'
      ? Disc
      : currentItem.type === 'game'
      ? Gamepad2
      : BookOpen;

  return (
    <section
      aria-label="Featured Cultural Spotlight"
      className="relative w-full overflow-hidden border-b border-white/10 bg-[#0B0A09] min-h-[520px] sm:min-h-[560px] lg:min-h-[600px] flex flex-col justify-between select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* ── Ambient Blurred Backdrop ────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`ambient-${currentItem.id}-${currentIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          {currentItem.backdropImage || currentItem.coverImage ? (
            <Image
              src={currentItem.backdropImage || currentItem.coverImage}
              alt=""
              fill
              priority={currentIndex === 0}
              sizes="100vw"
              className="object-cover blur-3xl scale-110 pointer-events-none"
              aria-hidden="true"
            />
          ) : null}
          {/* Radial color flare matching the active medium */}
          <div
            className="absolute inset-0 opacity-40 mix-blend-screen pointer-events-none"
            style={{
              background: `radial-gradient(circle at 75% 35%, ${currentItem.accentColor}35 0%, transparent 70%)`
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Dark Obsidian Scrim Vignettes (WCAG AA text contrast) */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/75 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/85 to-transparent pointer-events-none" />

      {/* ── Main Hero Content Area ───────────────────────────────────────── */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-16 z-10 w-full flex-grow flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          
          {/* Left Column: Metadata, Large Title & CTAs */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={`info-${currentItem.id}-${currentIndex}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4 sm:space-y-5"
              >
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border flex items-center gap-1.5 shadow-sm"
                    style={{
                      color: currentItem.accentColor,
                      backgroundColor: `${currentItem.accentColor}18`,
                      borderColor: `${currentItem.accentColor}35`
                    }}
                  >
                    <MediumIcon className="w-3.5 h-3.5" />
                    {currentItem.tag}
                  </span>

                  {currentItem.rating && (
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-1 rounded-md border border-amber-400/20 flex items-center gap-1">
                      <Star size={11} fill="currentColor" />
                      {currentItem.rating}
                    </span>
                  )}

                  {currentItem.year && (
                    <span className="text-[11px] font-medium text-[#8C857A] bg-white/5 px-2 py-1 rounded-md border border-white/10">
                      {currentItem.year}
                    </span>
                  )}

                  {currentItem.creator && (
                    <span className="text-[11px] font-medium text-[#B8B0A2] bg-white/5 px-2.5 py-1 rounded-md border border-white/10 truncate max-w-[200px]">
                      {currentItem.creator}
                    </span>
                  )}
                </div>

                {/* Large Display Title */}
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-[#F4EFEA] font-display max-w-2xl">
                  {currentItem.title}
                </h1>

                {/* Overview Description */}
                {currentItem.overview && (
                  <p className="text-xs sm:text-sm text-[#9E968B] max-w-xl leading-relaxed line-clamp-3">
                    {currentItem.overview}
                  </p>
                )}

                {/* Primary & Secondary Action CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-2 sm:pt-4">
                  <Link
                    href={currentItem.href}
                    className="flex items-center gap-2 px-6 py-3 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg hover:brightness-110 active:scale-95 cursor-pointer text-[#0B0A09]"
                    style={{ backgroundColor: currentItem.accentColor }}
                  >
                    <Play size={13} fill="currentColor" />
                    {currentItem.primaryCta}
                  </Link>

                  <Link
                    href="/library"
                    className="flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 text-[#F4EFEA] font-semibold text-xs tracking-wider rounded-xl transition-all border border-white/10 hover:border-white/20 active:scale-95 cursor-pointer"
                  >
                    <Bookmark size={13} />
                    Add to Library
                  </Link>

                  {/* Mobile Navigation Arrows */}
                  <div className="flex lg:hidden items-center gap-1 ml-auto">
                    <button
                      onClick={prevSlide}
                      aria-label="Previous Slide"
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition active:scale-95"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={nextSlide}
                      aria-label="Next Slide"
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition active:scale-95"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: Hero Cover Frame with Next/Image Priority on 1st Slide */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <AnimatePresence mode="wait">
              <motion.div
                key={`cover-${currentItem.id}-${currentIndex}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <Link
                  href={currentItem.href}
                  className="group relative block w-48 sm:w-56 md:w-64 aspect-[2/3] rounded-2xl overflow-hidden border border-white/15 hover:border-white/30 shadow-2xl transition-all duration-300 bg-[#141210]"
                  title={currentItem.title}
                >
                  <Image
                    src={currentItem.coverImage}
                    alt={currentItem.title}
                    fill
                    priority={currentIndex === 0}
                    sizes="(max-width: 640px) 192px, (max-width: 768px) 224px, 256px"
                    className="object-cover group-hover:scale-104 transition-transform duration-500"
                  />
                  {/* Subtle Scrim Gradient for Depth */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      Explore Release <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>

      {/* ── Bottom Strip: Medium Selectors & Progress Pips ───────────────── */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 z-10 w-full border-t border-white/5 pt-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Thumbnails / Medium Switchers (Steam / Apple Music style) */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide w-full sm:w-auto pb-1 sm:pb-0">
            {items.map((item, idx) => {
              const isActive = idx === currentIndex;
              const ItemIcon =
                item.type === 'movie'
                  ? Film
                  : item.type === 'music'
                  ? Disc
                  : item.type === 'game'
                  ? Gamepad2
                  : BookOpen;

              return (
                <button
                  key={`${item.id}-${idx}`}
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 text-left border ${
                    isActive
                      ? 'bg-white/10 text-white font-bold border-white/25 shadow-sm'
                      : 'bg-white/5 text-[#8C857A] hover:text-[#F2EDE4] hover:bg-white/10 border-white/5'
                  }`}
                  style={isActive ? { borderColor: `${item.accentColor}50` } : {}}
                >
                  {isActive && (
                    <motion.div
                      layoutId="heroMediumActiveIndicator"
                      className="absolute inset-0 rounded-xl -z-0 opacity-20"
                      style={{ backgroundColor: item.accentColor }}
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                    />
                  )}
                  <ItemIcon
                    size={14}
                    className="relative z-10"
                    style={{ color: isActive ? item.accentColor : undefined }}
                  />
                  <span className="relative z-10 text-xs truncate max-w-[110px] sm:max-w-[130px]">
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Chevron Controls & Progress Dots */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {/* Dots */}
            <div className="flex items-center gap-1.5">
              {items.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  onClick={() => setCurrentIndex(dotIdx)}
                  aria-label={`Jump to slide ${dotIdx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    dotIdx === currentIndex
                      ? 'w-6 bg-[#FF4B2B]'
                      : 'w-1.5 bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>

            {/* Prev/Next Buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={prevSlide}
                aria-label="Previous Slide"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition active:scale-95"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={nextSlide}
                aria-label="Next Slide"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition active:scale-95"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

