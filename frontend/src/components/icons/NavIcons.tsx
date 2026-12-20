'use client';

import { motion, useReducedMotion } from 'framer-motion';

type IconProps = {
  size?: number;
  strokeWidth?: number;
  active?: boolean;
  className?: string;
};

/**
 * Tiny hover/active animated SVG nav icons for Discover, Library, Tea, and Profile.
 * Plays a clear one-shot animation on route change (`active` flips true) and on hover/tap.
 * Respects OS `prefers-reduced-motion`. Zero GIFs or heavy Lottie payloads.
 */
export function DiscoverNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      key={active ? 'discover-active' : 'discover-idle'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      whileHover={reduce ? undefined : { rotate: 24 }}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <circle cx="12" cy="12" r="9.5" />
      <motion.polygon
        points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"
        initial={active && !reduce ? { rotate: -65 } : false}
        animate={active && !reduce ? { rotate: [-65, 22, -6, 0] } : { rotate: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        style={{ transformOrigin: '12px 12px' }}
      />
    </motion.svg>
  );
}

export function LibraryNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      key={active ? 'library-active' : 'library-idle'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      whileHover={reduce ? undefined : { y: -2 }}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {/* Leaning book rotates cleanly upright and settles */}
      <motion.path
        d="m16 6 4 14"
        initial={active && !reduce ? { rotate: -14 } : false}
        animate={active && !reduce ? { rotate: [-14, 10, -4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.52, ease: 'easeOut' }}
        style={{ transformOrigin: '16px 20px' }}
      />
      <motion.path
        d="M12 6v14"
        animate={active && !reduce ? { rotate: [0, -8, 4, 0], y: [0, -1.5, 0] } : { rotate: 0, y: 0 }}
        transition={{ duration: 0.48, delay: 0.04, ease: 'easeOut' }}
        style={{ transformOrigin: '12px 20px' }}
      />
      <motion.path
        d="M8 8v12"
        animate={active && !reduce ? { y: [0, -2, 0] } : { y: 0 }}
        transition={{ duration: 0.36, delay: 0.08, ease: 'easeOut' }}
      />
      <path d="M4 4v16" />
    </motion.svg>
  );
}

export function TeaNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      key={active ? 'tea-active' : 'tea-idle'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      whileHover={reduce ? undefined : { y: -2 }}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      {/* Staggered rising steam lines */}
      <motion.path
        d="M6 2v2"
        initial={active && !reduce ? { y: 3, opacity: 0.2 } : false}
        animate={active && !reduce ? { y: [3, -2.5, 0], opacity: [0.2, 1, 0.9] } : { y: 0, opacity: 0.85 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      />
      <motion.path
        d="M10 2v2"
        initial={active && !reduce ? { y: 3.5, opacity: 0.2 } : false}
        animate={active && !reduce ? { y: [3.5, -3, 0], opacity: [0.2, 1, 0.9] } : { y: 0, opacity: 0.85 }}
        transition={{ duration: 0.58, delay: 0.08, ease: 'easeOut' }}
      />
      <motion.path
        d="M14 2v2"
        initial={active && !reduce ? { y: 3, opacity: 0.2 } : false}
        animate={active && !reduce ? { y: [3, -2.5, 0], opacity: [0.2, 1, 0.9] } : { y: 0, opacity: 0.85 }}
        transition={{ duration: 0.55, delay: 0.16, ease: 'easeOut' }}
      />
    </motion.svg>
  );
}

export function ProfileNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      key={active ? 'profile-active' : 'profile-idle'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      whileHover={reduce ? undefined : { y: -2 }}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <motion.circle
        cx="12"
        cy="8"
        r="4"
        animate={active && !reduce ? { y: [0, -2.2, 0] } : { y: 0 }}
        transition={{ duration: 0.42, ease: 'easeOut' }}
      />
      <motion.path
        d="M5 20a7 7 0 0 1 14 0"
        initial={active && !reduce ? { scaleX: 0.88 } : false}
        animate={active && !reduce ? { scaleX: [0.88, 1.06, 1] } : { scaleX: 1 }}
        transition={{ duration: 0.42, ease: 'easeOut' }}
        style={{ transformOrigin: '12px 20px' }}
      />
    </motion.svg>
  );
}
