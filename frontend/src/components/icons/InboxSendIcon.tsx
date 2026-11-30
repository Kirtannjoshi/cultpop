'use client';

import { motion, useReducedMotion } from 'framer-motion';

type Props = {
  size?: number;
  strokeWidth?: number;
  /** Set true when a new message arrives. The plane nudges once. */
  pulse?: boolean;
  /** Shows a small accent dot for unread items. */
  unread?: boolean;
  className?: string;
};

export default function InboxSendIcon({
  size = 20,
  strokeWidth = 1.5,
  pulse = false,
  unread = false,
  className,
}: Props) {
  const reduce = useReducedMotion();

  return (
    <span
      className={`relative inline-flex items-center justify-center ${className ?? ''}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 14h5l1.5 2.5h5L16 14h5" />
        <path d="M3 14v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
        <motion.g
          key={pulse ? 'pulse' : 'idle'}
          initial={false}
          animate={
            pulse && !reduce
              ? { x: [0, 1.5, 0], y: [0, -1.5, 0] }
              : { x: 0, y: 0 }
          }
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <path d="M17 2 7 6l3.5 1.5L12 11.5z" />
          <path d="M17 2l-6.5 5.5" />
        </motion.g>
      </svg>
      {unread && (
        <span
          className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--accent)]"
          aria-label="Unread"
        />
      )}
    </span>
  );
}

