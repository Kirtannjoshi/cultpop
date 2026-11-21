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
      content: `You have full control over your cultural history. You can edit or delete your logged items, reviews, or entire account at any time via your account settings. To request a complete export of your personal logbook, contact privacy@cultpop.com.`
    }
  ];

  return (
    <div className="min-h-screen bg-[#0B0A09] text-[#F2EDE4] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8C857A] hover:text-[#1ED760] transition-colors"
          >
            <ArrowLeft size={14} /> Back to CultPop
          </Link>
          <span className="text-[11px] font-mono text-[#8C857A]">
            Last Updated: {lastUpdated}
          </span>
        </div>

        {/* Page Header */}
        <div className="border-b border-[#3A332B]/60 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1ED760]/10 border border-[#1ED760]/20 text-[#1ED760] text-[10px] font-black uppercase tracking-widest">
            <ShieldCheck size={12} /> Privacy First
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-display text-[#F2EDE4]">
            Privacy Policy
          </h1>
          <p className="text-sm sm:text-base text-[#8C857A] max-w-2xl leading-relaxed">
            Your cultural taste is personal. Here is our transparent commitment to safeguarding your data and privacy on CultPop.
          </p>
        </div>

        {/* Content Sections */}
        <div className="space-y-6">
          {sections.map((section, idx) => {
            const Icon = section.icon;
            return (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-[#181512]/90 border border-[#3A332B]/70 hover:border-[#1ED760]/40 transition-all duration-200 shadow-lg"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-[#1ED760]/10 border border-[#1ED760]/20 flex items-center justify-center text-[#1ED760]">
                    <Icon size={16} />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#F2EDE4] tracking-tight">
                    {section.title}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#8C857A] leading-relaxed pl-11">
                  {section.content}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer Navigation */}
        <div className="pt-6 border-t border-[#3A332B]/60 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8C857A]">
          <p>© {new Date().getFullYear()} CultPop. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-[#1ED760] transition-colors underline underline-offset-4">
              Terms of Service
            </Link>
            <Link href="/explore" className="hover:text-[#1ED760] transition-colors">
              Explore Catalog
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
