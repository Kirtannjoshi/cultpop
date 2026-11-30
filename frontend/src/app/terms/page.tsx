import { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, FileText, Scale, Lock, RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service — CultPop',
  description: 'CultPop terms of service, acceptable use policy, and community guidelines.',
};

export default function TermsPage() {
  const lastUpdated = 'October 14, 2026';

  const sections = [
    {
      icon: Scale,
      title: '1. Acceptance of Terms',
      content: `By accessing or using CultPop ("we", "our", or "the Platform"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Platform. CultPop is designed as a cultural logging, review, and discovery hub across cinema, music, literature, and gaming.`
    },
    {
      icon: Lock,
      title: '2. User Accounts & Security',
      content: `When you create an account on CultPop, you are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to provide accurate, current, and complete information during registration and to update such information to keep it accurate.`
    },
    {
      icon: FileText,
      title: '3. Cultural Content & Community Guidelines',
      content: `CultPop encourages lively discourse, reviews, ratings, and curated lists. However, you agree not to submit content that is unlawful, defamatory, harassing, hateful, or infringing on intellectual property rights. We reserve the right to remove any content or suspend accounts that violate these community standards.`
    },
    {
      icon: ShieldCheck,
      title: '4. Intellectual Property & Attribution',
      content: `All metadata, poster imagery, album artwork, book covers, and game information displayed on CultPop are the property of their respective creators and distributors. CultPop sources data via authorized public APIs including TMDB, Spotify, Apple Music / iTunes, IGDB, Google Books, and Comic Vine under fair-use commentary, criticism, and cataloging principles.`
    },
    {
      icon: AlertCircle,
      title: '5. Limitation of Liability & Third-Party Links',
      content: `CultPop provides media discovery links and streaming availability pointers to third-party services (e.g., Netflix, Steam, Spotify, Apple Books). We do not control or endorse external content and are not liable for transactions or availability discrepancies on third-party platforms.`
    },
    {
      icon: RefreshCw,
      title: '6. Modifications & Contact',
      content: `We may revise these Terms of Service periodically. Continued use of CultPop after updates constitutes acceptance of the new terms. If you have questions regarding these terms, contact us at support@cultpop.me.`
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
            <Scale size={14} strokeWidth={1.5} /> Legal agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] font-display text-[var(--text-primary)]">
            Terms of service
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Welcome to CultPop. Please read these terms carefully before exploring, logging, or reviewing cinema, music, books, and games on our platform.
          </p>

          {/* Table of Contents */}
          <nav aria-label="Terms sections" className="pt-2 flex flex-wrap gap-2">
            {sections.map((section, idx) => (
              <a
                key={idx}
                href={`#terms-section-${idx + 1}`}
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
                id={`terms-section-${idx + 1}`}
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
            <Link href="/privacy" className="hover:text-[var(--accent)] transition-colors underline underline-offset-4">
              Privacy policy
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
