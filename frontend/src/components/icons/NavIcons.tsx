'use client';

import { motion, useReducedMotion } from 'framer-motion';

type IconProps = {
  size?: number;
  strokeWidth?: number;
  active?: boolean;
  className?: string;
};

/**
 * Tiny hover/active animated SVG nav icons for Library, Tea, and Profile.
 * Zero GIFs or heavy Lottie payloads; fully respects prefers-reduced-motion.
 */
export function LibraryNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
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
      initial={false}
      whileHover={reduce ? undefined : { y: -1 }}
      animate={active && !reduce ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      <path d="m16 6 4 14" />
      <path d="M12 6v14" />
      <path d="M8 8v12" />
      <path d="M4 4v16" />
    </motion.svg>
  );
}

export function TeaNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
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
      initial={false}
      whileHover={reduce ? undefined : { y: -1 }}
      animate={active && !reduce ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <motion.path
        d="M6 2v2M10 2v2M14 2v2"
        animate={active && !reduce ? { y: [0, -1.2, 0], opacity: [0.6, 1, 0.6] } : { y: 0, opacity: 0.85 }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
}

export function ProfileNavIcon({ size = 20, strokeWidth = 1.5, active = false, className = '' }: IconProps) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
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
      initial={false}
      whileHover={reduce ? undefined : { y: -1 }}
      animate={active && !reduce ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </motion.svg>
  );
}

