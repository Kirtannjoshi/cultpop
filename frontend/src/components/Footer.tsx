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
    <footer className="w-full bg-transparent border-t border-white/5 text-[#8C857A] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-20 md:pb-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span>© {new Date().getFullYear()} CultPop</span>
            <button
              onClick={handleSecretAdminTrigger}
              className="text-[#8C857A]/20 hover:text-[#FF4B2B] transition-colors cursor-default select-none"
              aria-label="Emblem"
            >
              ·
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#8C857A]/60">
            <Link href="/terms" className="hover:text-[#F2EDE4]/80 transition-colors">
              Terms
            </Link>
            <span className="text-[#3A332B]">·</span>
            <Link href="/privacy" className="hover:text-[#F2EDE4]/80 transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
