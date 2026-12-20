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
 * Uses a keyed one-shot animation when `active` flips true (route change),
 * plus subtle hover/tap feedback. No infinite loops, no GIFs.
 * Fully respects OS `prefers-reduced-motion`.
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
      whileHover={reduce ? undefined : { rotate: 18 }}
      whileTap={reduce ? undefined : { scale: 0.92 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <circle cx="12" cy="12" r="9.5" />
      <motion.polygon
        points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"
        initial={active && !reduce ? { rotate: -35, transformOrigin: '12px 12px' } : false}
        animate={active && !reduce ? { rotate: [0, 12, 0] } : { rotate: 0 }}
        transition={{ duration: 0.42, ease: 'easeOut' }}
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
      whileHover={reduce ? undefined : { y: -1.5 }}
      whileTap={reduce ? undefined : { scale: 0.92 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <motion.path
        d="m16 6 4 14"
        initial={active && !reduce ? { rotate: -10 } : false}
        animate={active && !reduce ? { rotate: [0, 8, 0] } : { rotate: 0 }}
        transition={{ duration: 0.36, ease: 'easeOut' }}
        style={{ transformOrigin: '16px 20px' }}
      />
      <motion.path
        d="M12 6v14"
        animate={active && !reduce ? { y: [0, -1.8, 0] } : { y: 0 }}
        transition={{ duration: 0.3, delay: 0.05, ease: 'easeOut' }}
      />
      <motion.path
        d="M8 8v12"
        animate={active && !reduce ? { y: [0, -1.4, 0] } : { y: 0 }}
        transition={{ duration: 0.28, delay: 0.02, ease: 'easeOut' }}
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
      whileHover={reduce ? undefined : { y: -1.5 }}
      whileTap={reduce ? undefined : { scale: 0.92 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <motion.path
        d="M6 2v2M10 2v2M14 2v2"
        initial={active && !reduce ? { y: 1.5, opacity: 0.3 } : false}
        animate={active && !reduce ? { y: [1.5, -1.5, 0], opacity: [0.4, 1, 0.9] } : { y: 0, opacity: 0.85 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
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
      whileHover={reduce ? undefined : { y: -1.5 }}
      whileTap={reduce ? undefined : { scale: 0.92 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <motion.circle
        cx="12"
        cy="8"
        r="4"
        animate={active && !reduce ? { y: [0, -1.6, 0] } : { y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <motion.path
        d="M5 20a7 7 0 0 1 14 0"
        initial={active && !reduce ? { scaleX: 0.9 } : false}
        animate={active && !reduce ? { scaleX: [0.92, 1.04, 1] } : { scaleX: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        style={{ transformOrigin: '12px 20px' }}
      />
    </motion.svg>
  );
}
