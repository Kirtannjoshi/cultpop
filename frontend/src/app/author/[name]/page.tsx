import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { BookOpen, Globe, ArrowLeft } from 'lucide-react';
import { AuthorClientLayout } from '@/components/AuthorClientLayout';

interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
  subjects: string[];
}

interface AuthorBio {
  bio: string;
  thumbnail: string | null;
  wikipediaUrl: string | null;
}

async function getAuthorBooks(name: string): Promise<Book[]> {
  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=inauthor:${encodeURIComponent('"' + name + '"')}&maxResults=20&printType=books`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items || []).map((item: any) => {
      const info = item.volumeInfo || {};
      return {
        id: item.id,
        title: info.title || 'Unknown Title',
        author: info.authors ? info.authors[0] : 'Unknown Author',
        coverUrl: info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null,
        firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
        subjects: info.categories ? info.categories.slice(0, 3) : []
      };
    });
  } catch {
    return [];
  }
}

async function getAuthorBio(name: string): Promise<AuthorBio> {
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/\s+/g, '_'))}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      return {
        bio: data.extract || `No biography available.`,
        thumbnail: data.thumbnail?.source || null,
        wikipediaUrl: data.content_urls?.desktop?.page || null
      };
    }
  } catch {}
  return {
    bio: `Author biography details for ${name} are currently not available.`,
    thumbnail: null,
    wikipediaUrl: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(name)}`
  };
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  const decodedName = decodeURIComponent(name);
  return {
    title: `${decodedName} Books & Bio - CultPop`,
    description: `Browse books written by ${decodedName} and read their full biography on CultPop.`
  };
}

export default async function AuthorPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const decodedName = decodeURIComponent(name);
  
  const [books, bioData] = await Promise.all([
    getAuthorBooks(decodedName),
    getAuthorBio(decodedName)
  ]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white relative pb-20">
      {/* Blurred Portrait Backdrop */}
      <div className="absolute top-0 left-0 w-full h-[50vh] pointer-events-none overflow-hidden z-0 opacity-10">
        {bioData.thumbnail && (
          <Image
            src={bioData.thumbnail}
            alt="author backdrop"
            fill
            className="object-cover blur-[80px] scale-125"
            priority
          />
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 pt-24 relative z-10">
        {/* Back Link */}
        <Link
          href="/"
          className="fixed top-[4.25rem] left-3 z-50 flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-white/80 text-xs font-semibold hover:bg-black/90 active:scale-95 transition-all shadow-lg cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft size={14} />
          Back
        </Link>

        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-center sm:items-start text-center sm:text-left border-b border-white/5 pb-8">
          {/* Portrait Photo */}
          <div className="flex-shrink-0">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden bg-white/5 border border-white/10 relative shadow-2xl">
              {bioData.thumbnail ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={bioData.thumbnail}
                  alt={decodedName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-black text-white/20">
                  {decodedName[0]}
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col justify-center gap-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] block">Author & Curator</span>
            <h1 className="text-3xl md:text-5xl font-black leading-tight text-white">
              {decodedName}
            </h1>
            
            {bioData.wikipediaUrl && (
              <a
                href={bioData.wikipediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors"
              >
                <Globe size={14} />
                <span>Wikipedia profile</span>
              </a>
            )}
          </div>
        </div>

        {/* Bio Section */}
        <div className="mt-8 max-w-3xl space-y-3">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Biography</h3>
          <p className="text-zinc-300 text-sm md:text-base leading-relaxed">
            {bioData.bio}
          </p>
        </div>

        {/* Dynamic Author client grid for bookmarks syncing */}
        <div className="mt-12">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-6 border-b border-white/5 pb-2">Books by {decodedName}</h3>
          <AuthorClientLayout initialBooks={books} />
        </div>
      </div>
    </div>
  );
}
