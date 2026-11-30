'use client';

type Props = {
  size?: number;
  strokeWidth?: number;
  /** Shows a small accent dot for unread notifications. */
  unread?: boolean;
  className?: string;
};

export default function NotificationIcon({
  size = 20,
  strokeWidth = 1.5,
  unread = false,
  className,
}: Props) {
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
        <path d="M5 14V9a7 7 0 0 1 14 0v5" />
        <path d="M3 14h5l1.5 2.5h5L16 14h5" />
        <path d="M3 14v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
        <g transform="translate(12 8.4) scale(0.36) translate(-12 -12)" strokeWidth={3.6}>
          <circle cx="12" cy="12" r="4" />
          <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
        </g>
      </svg>
      {unread && (
        <span
          className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--accent)]"
          aria-label="Unread notifications"
        />
      )}
    </span>
  );
}

