'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function Footer() {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);

  // Hidden admin access: 5 quick clicks on the secret emblem
  const handleSecretAdminTrigger = () => {
    const next = clickCount + 1;
    if (next >= 5) {
      setClickCount(0);
      router.push('/admin');
    } else {
      setClickCount(next);
      setTimeout(() => setClickCount(0), 3000);
    }
  };

  return (
    <footer className="w-full bg-transparent border-t border-[var(--border-subtle)] text-[var(--text-muted)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 md:pb-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span>© {new Date().getFullYear()} CultPop</span>
            <button
              type="button"
              onClick={handleSecretAdminTrigger}
              className="text-[var(--text-muted)]/30 hover:text-[var(--accent)] transition-colors duration-150 cursor-default select-none"
              aria-label="Emblem"
            >
              ·
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <a href="mailto:support@cultpop.me" className="hover:text-[var(--text-primary)] transition-colors duration-150">
              support@cultpop.me
            </a>
            <span className="text-[var(--border)]">·</span>
            <Link href="/terms" className="hover:text-[var(--text-primary)] transition-colors duration-150">
              Terms
            </Link>
            <span className="text-[var(--border)]">·</span>
            <Link href="/privacy" className="hover:text-[var(--text-primary)] transition-colors duration-150">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
