import { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Eye, Database, Cookie, Lock, UserCheck, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — CultPop',
  description: 'Learn how CultPop protects your privacy, personal logbook data, and account details.',
};

export default function PrivacyPage() {
  const lastUpdated = 'October 14, 2026';

  const sections = [
    {
      icon: Eye,
      title: '1. Information We Collect',
      content: `We collect information you directly provide when registering an account, including your username, email address, and encrypted password. As you use CultPop, we collect your cultural logs, ratings, reviews, curated lists, and media preferences (such as genre affinities).`
    },
    {
      icon: Database,
      title: '2. How We Use Your Information',
      content: `Your information is used strictly to power your personalized cultural logbook, generate recommendations tailored to your taste, calculate genre affinities, display community discussions, and improve the speed and responsiveness of our media queries.`
    },
    {
      icon: Cookie,
      title: '3. Local Storage & Session Data',
      content: `CultPop uses local storage to preserve your client-side theme preference (dark/light), recent audio preview volume, active filter tabs, and authentication tokens for seamless navigation. We do not use intrusive third-party advertising cookies.`
    },
    {
      icon: ShieldCheck,
      title: '4. Third-Party Media Integrations',
      content: `CultPop interfaces with trusted third-party APIs (TMDB for cinema, Spotify & Apple Music for audio previews, IGDB for games, Google Books and Comic Vine for literature). These services may collect IP or device data according to their individual privacy terms when media previews are retrieved.`
    },
    {
      icon: Lock,
      title: '5. Data Security & Storage',
      content: `We implement industry-standard cryptographic hashing (bcrypt) and JSON Web Tokens (JWT) to secure user authentication. Database connections and API transmissions are encrypted using SSL/TLS protocols.`
    },
    {
      icon: UserCheck,
      title: '6. Your Rights & Data Portability',
      content: `You have full control over your cultural history. You can edit or delete your logged items, reviews, or entire account at any time via your account settings. To request a complete export of your personal logbook, contact support@cultpop.me.`
    }
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft size={14} strokeWidth={1.5} /> Back to CultPop
          </Link>
          <span className="text-[11px] text-[var(--text-muted)]">
            Last updated: {lastUpdated}
          </span>
        </div>

        {/* Page Header */}
        <div className="border-b border-[var(--border-subtle)] pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-medium">
            <ShieldCheck size={14} strokeWidth={1.5} /> Privacy first
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] font-display text-[var(--text-primary)]">
            Privacy policy
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Your cultural taste is personal. Here is our transparent commitment to safeguarding your data and privacy on CultPop.
          </p>

          {/* Table of Contents */}
          <nav aria-label="Privacy policy sections" className="pt-2 flex flex-wrap gap-2">
            {sections.map((section, idx) => (
              <a
                key={idx}
                href={`#privacy-section-${idx + 1}`}
                className="px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                {section.title}
              </a>
            ))}
          </nav>
        </div>

        {/* Content Sections */}
        <div className="space-y-5">
          {sections.map((section, idx) => {
            const Icon = section.icon;
            return (
              <div
                key={idx}
                id={`privacy-section-${idx + 1}`}
                className="scroll-mt-24 p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/30 transition-colors duration-200"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
                    <Icon size={16} strokeWidth={1.5} />
                  </div>
                  <h2 className="text-base sm:text-lg font-medium text-[var(--text-primary)] tracking-tight">
                    {section.title}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed pl-11">
                  {section.content}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer Navigation */}
        <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} CultPop. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-[var(--accent)] transition-colors underline underline-offset-4">
              Terms of service
            </Link>
            <Link href="/explore" className="hover:text-[var(--accent)] transition-colors">
              Explore catalog
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
