/**
 * CultPop Literary & Sequential Art Engine (Books & Comics)
 * Noise reduction, high-res cover enhancement, and rich metadata normalization.
 */

/**
 * Strips HTML tags, decodes HTML entities, and removes publisher noise/boilerplate.
 */
export function cleanBookDescription(raw?: string | null): string {
  if (!raw) return 'A celebrated cultural work curated for CultPop readers.';

  let text = raw
    // Decode common entities
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    // Strip HTML tags
    .replace(/<[^>]*>/g, ' ')
    // Remove typical noise headers
    .replace(/^Source Wikipedia[^.]*\./i, '')
    .replace(/Includes bibliographical references[^.]*\./i, '')
    .replace(/^From the Inside Flap:?\s*/i, '')
    .replace(/^From the Back Cover:?\s*/i, '')
    .replace(/^Editorial Reviews:?\s*/i, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim();

  return text || 'A celebrated cultural work curated for CultPop readers.';
}

/**
 * Transforms low-res Google Books and Comic thumbnails into high-res cover art.
 * Removes fake curled page edges (&edge=curl) and upgrades zoom levels.
 */
export function enhanceBookCover(url?: string | null, isbn?: string | null): string {
  if (url) {
    let enhanced = url.replace(/^http:/, 'https:');
    // Remove ugly Google Books edge curl
    enhanced = enhanced.replace(/&edge=curl/g, '');
    // Upgrade zoom levels
    enhanced = enhanced.replace(/zoom=[1-5]/g, 'zoom=0');

    // If already valid https URL
    if (enhanced.startsWith('https://')) {
      return enhanced;
    }
  }

  // Fallback to Open Library high-res cover if ISBN is present
  if (isbn) {
    const cleanIsbn = isbn.replace(/[^0-9X]/gi, '');
    if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
      return `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg?default=false`;
    }
  }

  // Fallback placeholder
  return url || 'https://covers.openlibrary.org/b/id/10134704-L.jpg';
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  firstPublishYear: string;
  subjects: string[];
  description: string;
  pageCount: number;
  rating?: number;
  isComic?: boolean;
  publisher?: string;
  isbn?: string;
  issueNumber?: string;
  seriesName?: string;
}

// ═════════════════════════════════════════════════════════════════════════
// 📚 CURATED LITERARY MASTERPIECES (Cinema, Sci-Fi, Theory, Award-Winners)
// ═════════════════════════════════════════════════════════════════════════
export const CURATED_MASTERPIECE_BOOKS: Record<string, BookItem[]> = {
  bestsellers: [
    {
      id: 'dune-frank-herbert',
      title: 'Dune',
      author: 'Frank Herbert',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg',
      firstPublishYear: '1965',
      subjects: ['Science Fiction', 'Space Opera', 'Hugo & Nebula Winner'],
      description: 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world where the only thing of value is the spice melange, a drug capable of extending life and enhancing consciousness.',
      pageCount: 688,
      rating: 4.8,
      publisher: 'Chilton Books'
    },
    {
      id: 'american-prometheus',
      title: 'American Prometheus: The Triumph and Tragedy of J. Robert Oppenheimer',
      author: 'Kai Bird & Martin J. Sherwin',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780375726262-L.jpg',
      firstPublishYear: '2005',
      subjects: ['Biography', 'History', 'Pulitzer Prize Winner'],
      description: 'The definitive Pulitzer Prize-winning biography of J. Robert Oppenheimer, father of the atomic bomb, exploring his brilliant rise and tragic fall through the political crosshairs of the Cold War.',
      pageCount: 720,
      rating: 4.9,
      publisher: 'Knopf'
    },
    {
      id: 'neuromancer-gibson',
      title: 'Neuromancer',
      author: 'William Gibson',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780441569595-L.jpg',
      firstPublishYear: '1984',
      subjects: ['Cyberpunk', 'Sci-Fi', 'Hugo, Nebula & Philip K. Dick Winner'],
      description: 'The Matrix is a world within the world, a global consensus-hallucination. Case was the sharpest data-thief in cyberspace until he crossed the wrong people and they crippled his nervous system.',
      pageCount: 320,
      rating: 4.7,
      publisher: 'Ace Books'
    },
    {
      id: 'blood-meridian',
      title: 'Blood Meridian: Or the Evening Redness in the West',
      author: 'Cormac McCarthy',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780679728757-L.jpg',
      firstPublishYear: '1985',
      subjects: ['Western', 'Literature', 'Modern Classic'],
      description: 'An epic novel of the violence and depravity that attended America’s westward expansion, Blood Meridian brilliantly subverts the conventions of the Western novel and the mythology of the Wild West.',
      pageCount: 368,
      rating: 4.9,
      publisher: 'Random House'
    },
    {
      id: 'do-androids-dream',
      title: 'Do Androids Dream of Electric Sheep?',
      author: 'Philip K. Dick',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780345404473-L.jpg',
      firstPublishYear: '1968',
      subjects: ['Sci-Fi', 'Noir', 'Dystopian'],
      description: 'By 2021, the World War has killed millions, driving entire species into extinction. Rick Deckard is an officially licensed bounty hunter tasked with retiring rogue replicants on a ruined Earth.',
      pageCount: 240,
      rating: 4.6,
      publisher: 'Doubleday'
    },
    {
      id: 'solaris-lem',
      title: 'Solaris',
      author: 'Stanisław Lem',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780156027601-L.jpg',
      firstPublishYear: '1961',
      subjects: ['Cosmic Sci-Fi', 'Philosophy', 'Psychological Fiction'],
      description: 'A psychologist arrives at a research station hovering above the oceanic planet Solaris to study its strange sentient ocean, which begins extracting their deepest guilts as living flesh.',
      pageCount: 224,
      rating: 4.7,
      publisher: 'Wydawnictwo Literackie'
    }
  ],

  screenplays: [
    {
      id: 'godfather-screenplay',
      title: 'The Godfather: The Complete Screenplay Notebook',
      author: 'Francis Ford Coppola & Mario Puzo',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781682450741-L.jpg',
      firstPublishYear: '1972',
      subjects: ['Cinema', 'Screenwriting', 'Masterpiece'],
      description: 'The complete shooting script with Coppola’s handwritten margin notes, casting visions, and master directing philosophies that shaped the cinematic titan.',
      pageCount: 400,
      rating: 5.0,
      publisher: 'Regan Arts'
    },
    {
      id: 'pulp-fiction-screenplay',
      title: 'Pulp Fiction: A Screenplay',
      author: 'Quentin Tarantino',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781562827687-L.jpg',
      firstPublishYear: '1994',
      subjects: ['Screenwriting', 'Dialogue', 'Academy Award Winner'],
      description: 'Tarantino’s Academy Award-winning screenplay featuring the nonlinear narrative, unforgettable monologue cadences, and pop-culture riffs.',
      pageCount: 208,
      rating: 4.9,
      publisher: 'Miramax Books'
    },
    {
      id: 'chinatown-screenplay',
      title: 'Chinatown: The Screenplay',
      author: 'Robert Towne',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780802134448-L.jpg',
      firstPublishYear: '1974',
      subjects: ['Film Noir', 'Screenplay Craft', 'Mystery'],
      description: 'Widely considered the golden standard of modern three-act screenplay structure and cinematic detective storytelling.',
      pageCount: 176,
      rating: 4.8,
      publisher: 'Grove Press'
    },
    {
      id: 'sculpting-in-time',
      title: 'Sculpting in Time: Reflections on the Cinema',
      author: 'Andrei Tarkovsky',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780292776241-L.jpg',
      firstPublishYear: '1986',
      subjects: ['Film Theory', 'Aesthetics', 'Philosophy'],
      description: 'Tarkovsky’s profound meditation on cinema as the art of capturing time, exploring rhythm, spiritual resonance, and visual truth.',
      pageCount: 256,
      rating: 4.9,
      publisher: 'University of Texas Press'
    },
    {
      id: 'making-movies-lumet',
      title: 'Making Movies: Behind the Lens Masterclass',
      author: 'Sidney Lumet',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780679756606-L.jpg',
      firstPublishYear: '1995',
      subjects: ['Directing', 'Filmmaking', 'Craft'],
      description: 'From camera lenses to actor rehearsals, director Sidney Lumet provides the definitive hands-on guide to making real cinema.',
      pageCount: 240,
      rating: 4.8,
      publisher: 'Vintage'
    },
    {
      id: 'hitchcock-truffaut',
      title: 'Hitchcock/Truffaut: The Definitive Interview',
      author: 'François Truffaut',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780671604295-L.jpg',
      firstPublishYear: '1966',
      subjects: ['Film History', 'Suspense', 'Director Masterclass'],
      description: 'The legendary week-long conversation between the Master of Suspense and French New Wave pioneer François Truffaut.',
      pageCount: 368,
      rating: 4.9,
      publisher: 'Simon & Schuster'
    }
  ],

  comics: [
    {
      id: 'watchmen-deluxe',
      title: 'Watchmen',
      author: 'Alan Moore & Dave Gibbons',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781401245252-L.jpg',
      firstPublishYear: '1986',
      subjects: ['Graphic Novel', 'DC Comics', 'Hugo Award Winner'],
      description: 'A Hugo Award-winning graphic novel that revolutionized sequential art, dissecting power, morality, and the human condition against the backdrop of an alternate Cold War.',
      pageCount: 416,
      isComic: true,
      rating: 5.0,
      publisher: 'DC Comics'
    },
    {
      id: 'sandman-preludes',
      title: 'The Sandman: Preludes & Nocturnes',
      author: 'Neil Gaiman',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781401225759-L.jpg',
      firstPublishYear: '1989',
      subjects: ['Dark Fantasy', 'Vertigo / DC', 'Mythology'],
      description: 'Morpheus, Lord of the Dreaming, escapes a century-long imprisonment and journeys across realms to reclaim his tools of power.',
      pageCount: 240,
      isComic: true,
      rating: 4.9,
      publisher: 'Vertigo / DC Comics'
    },
    {
      id: 'batman-dark-knight-returns',
      title: 'Batman: The Dark Knight Returns',
      author: 'Frank Miller',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781563893421-L.jpg',
      firstPublishYear: '1986',
      subjects: ['Graphic Novel', 'DC Comics', 'Cyberpunk Noir'],
      description: 'A masterpiece of modern comic storytelling that re-imagined the Dark Knight as a tired, aging vigilante fighting for Gotham in a dystopian world.',
      pageCount: 224,
      isComic: true,
      rating: 4.9,
      publisher: 'DC Comics'
    },
    {
      id: 'saga-volume-1',
      title: 'Saga: Volume 1',
      author: 'Brian K. Vaughan & Fiona Staples',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781607066019-L.jpg',
      firstPublishYear: '2012',
      subjects: ['Space Opera', 'Image Comics', 'Eisner & Hugo Winner'],
      description: 'When two soldiers from opposite sides of a galactic war fall in love, they risk everything to bring a fragile new life into a dangerous world.',
      pageCount: 160,
      isComic: true,
      rating: 4.8,
      publisher: 'Image Comics'
    },
    {
      id: 'spider-man-blue',
      title: 'Spider-Man: Blue',
      author: 'Jeph Loeb & Tim Sale',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780785110712-L.jpg',
      firstPublishYear: '2002',
      subjects: ['Marvel Comics', 'Superhero Drama', 'Romance'],
      description: 'Peter Parker reflects back on the love of his life, Gwen Stacy, looking back at the early days of Spider-Man with wistful, evocative art by Tim Sale.',
      pageCount: 168,
      isComic: true,
      rating: 4.8,
      publisher: 'Marvel Comics'
    },
    {
      id: 'akira-volume-1',
      title: 'Akira: Volume 1',
      author: 'Katsuhiro Otomo',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781935429005-L.jpg',
      firstPublishYear: '1982',
      subjects: ['Manga', 'Cyberpunk', 'Post-Apocalyptic'],
      description: 'In Neo-Tokyo, rebuilt after World War III, a teenage biker gang gets caught in a government conspiracy involving psychic children and terrifying cosmic power.',
      pageCount: 360,
      isComic: true,
      rating: 4.9,
      publisher: 'Kodansha Comics'
    }
  ],

  theory: [
    {
      id: 'simulacra-simulation',
      title: 'Simulacra and Simulation',
      author: 'Jean Baudrillard',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780472065219-L.jpg',
      firstPublishYear: '1981',
      subjects: ['Philosophy', 'Media Theory', 'Postmodernism'],
      description: 'Baudrillard’s foundational philosophical work on symbols, hyperreality, and media reproduction that famously inspired The Matrix.',
      pageCount: 164,
      rating: 4.7,
      publisher: 'University of Michigan Press'
    },
    {
      id: 'medium-is-the-massage',
      title: 'The Medium is the Massage: An Inventory of Effects',
      author: 'Marshall McLuhan & Quentin Fiore',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9781584230700-L.jpg',
      firstPublishYear: '1967',
      subjects: ['Media Studies', 'Visual Culture', 'Modern Thought'],
      description: 'A revolutionary visual exploration of how electronic technology reshapes sensory perception, human communication, and societal structures.',
      pageCount: 160,
      rating: 4.8,
      publisher: 'Penguin Books'
    },
    {
      id: 'ways-of-seeing',
      title: 'Ways of Seeing: Based on the BBC Television Series',
      author: 'John Berger',
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780140135152-L.jpg',
      firstPublishYear: '1972',
      subjects: ['Art History', 'Visual Culture', 'Aesthetics'],
      description: 'One of the most influential books on art and visual literacy ever published, analyzing how images carry ideology, gender politics, and commercial desire.',
      pageCount: 176,
      rating: 4.8,
      publisher: 'Penguin Classics'
    }
  ]
};

