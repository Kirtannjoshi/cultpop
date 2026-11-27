export interface CuratedMovie {
  id: number;
  title: string;
  poster_path: string;
  backdrop_path: string;
  vote_average: number;
  release_date: string;
  overview: string;
  genres: { id: number; name: string }[];
  category?: 'trending' | 'now_playing' | 'recommended' | 'cult';
}

export const CURATED_MOVIES: CuratedMovie[] = [
  {
    id: 558449,
    title: 'Gladiator II',
    poster_path: '/2cxhvwyEwRlysAmRH4iodkvo0z5.jpg',
    backdrop_path: '/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    vote_average: 6.8,
    release_date: '2024-11-15',
    overview:
      'Years after witnessing the death of the revered hero Maximus at the hands of his uncle, Lucius must enter the Colosseum after his home is conquered by the tyrannical Emperors who now lead Rome with an iron fist.',
    genres: [
      { id: 28, name: 'Action' },
      { id: 12, name: 'Adventure' },
      { id: 18, name: 'Drama' },
    ],
    category: 'now_playing',
  },
  {
    id: 1184918,
    title: 'The Wild Robot',
    poster_path: '/wTnV3PCVW5O92JMrFvvrRilWUK.jpg',
    backdrop_path: '/v9acaWVxToYxIjIKu32q4rKq4z9.jpg',
    vote_average: 8.4,
    release_date: '2024-09-27',
    overview:
      'After a shipwreck, an intelligent robot called Roz is stranded on an uninhabited island. To survive the harsh environment, Roz bonds with the island’s animals and cares for an orphaned baby goose.',
    genres: [
      { id: 16, name: 'Animation' },
      { id: 878, name: 'Sci-Fi' },
      { id: 10751, name: 'Family' },
    ],
    category: 'trending',
  },
  {
    id: 933260,
    title: 'The Substance',
    poster_path: '/lQYX8e5bW8d09f3oXv2BqV0G18b.jpg',
    backdrop_path: '/84Qth2rZ6k74WdYw9C1rY0a9vJ9.jpg',
    vote_average: 7.3,
    release_date: '2024-09-20',
    overview:
      'A fading celebrity takes a black-market drug: a cell-replicating substance that temporarily creates a younger, better version of herself.',
    genres: [
      { id: 27, name: 'Horror' },
      { id: 878, name: 'Sci-Fi' },
      { id: 18, name: 'Drama' },
    ],
    category: 'trending',
  },
  {
    id: 693134,
    title: 'Dune: Part Two',
    poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    backdrop_path: '/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    vote_average: 8.2,
    release_date: '2024-03-01',
    overview:
      'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
    genres: [
      { id: 878, name: 'Sci-Fi' },
      { id: 12, name: 'Adventure' },
    ],
    category: 'trending',
  },
  {
    id: 1064213,
    title: 'Anora',
    poster_path: '/7MrgIUeq0DDuvwh6UtRB3o7M8io.jpg',
    backdrop_path: '/uKb22E5wwG72qRGe2J0xXvO7Z0n.jpg',
    vote_average: 7.7,
    release_date: '2024-10-18',
    overview:
      'Anora, a young sex worker from Brooklyn, gets her chance at a Cinderella story when she meets and impulsively marries the son of an oligarch.',
    genres: [
      { id: 35, name: 'Comedy' },
      { id: 18, name: 'Drama' },
      { id: 10749, name: 'Romance' },
    ],
    category: 'now_playing',
  },
  {
    id: 974576,
    title: 'Conclave',
    poster_path: '/m5x8ptsSZRuf2hST6ehU3WW39i3.jpg',
    backdrop_path: '/vZG7PrJ9hN0lSm6x6d9aL0aQ2V2.jpg',
    vote_average: 7.2,
    release_date: '2024-10-25',
    overview:
      'After the unexpected death of the Pope, Cardinal Lawrence is tasked with managing one of the world’s most secretive and ancient events: selecting a new Pope.',
    genres: [
      { id: 18, name: 'Drama' },
      { id: 53, name: 'Thriller' },
      { id: 9648, name: 'Mystery' },
    ],
    category: 'now_playing',
  },
  {
    id: 945961,
    title: 'Alien: Romulus',
    poster_path: '/b33nnKl1GSFbao8l3Ki8dup9Y8n.jpg',
    backdrop_path: '/9SSEUrSqhljBMzRe4aBTh17r0aC.jpg',
    vote_average: 7.3,
    release_date: '2024-08-16',
    overview:
      'While scavenging the deep ends of a derelict space station, a group of young space colonizers come face to face with the most terrifying life form in the universe.',
    genres: [
      { id: 27, name: 'Horror' },
      { id: 878, name: 'Sci-Fi' },
    ],
    category: 'now_playing',
  },
  {
    id: 533535,
    title: 'Deadpool & Wolverine',
    poster_path: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    backdrop_path: '/yDHYTjA3R0ne82cu403zOzgu3X.jpg',
    vote_average: 7.7,
    release_date: '2024-07-26',
    overview:
      'A listless Wade Wilson toils away in civilian life with his days as the morally flexible mercenary Deadpool behind him. But when his homeworld faces an existential threat, he must team up with a reluctant Wolverine.',
    genres: [
      { id: 28, name: 'Action' },
      { id: 35, name: 'Comedy' },
    ],
    category: 'trending',
  },
  {
    id: 786892,
    title: 'Furiosa: A Mad Max Saga',
    poster_path: '/iADOJ8Zymht2JPMoy3R7xUMZ51f.jpg',
    backdrop_path: '/wNAhuOZ3Zf84jCI5TeTV5Y15Hcj.jpg',
    vote_average: 7.6,
    release_date: '2024-05-24',
    overview:
      'As the world fell, young Furiosa is snatched from the Green Place of Many Mothers and falls into the hands of a great Biker Horde led by the Warlord Dementus.',
    genres: [
      { id: 28, name: 'Action' },
      { id: 12, name: 'Adventure' },
    ],
    category: 'recommended',
  },
  {
    id: 872585,
    title: 'Oppenheimer',
    poster_path: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdrop_path: '/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    vote_average: 8.1,
    release_date: '2023-07-21',
    overview:
      'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II.',
    genres: [
      { id: 18, name: 'Drama' },
      { id: 36, name: 'History' },
    ],
    category: 'recommended',
  },
  {
    id: 157336,
    title: 'Interstellar',
    poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop_path: '/rAiYTkgQnaAcrycqOXWhBiKuIZk.jpg',
    vote_average: 8.4,
    release_date: '2014-11-07',
    overview:
      'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
    genres: [
      { id: 12, name: 'Adventure' },
      { id: 18, name: 'Drama' },
      { id: 878, name: 'Sci-Fi' },
    ],
    category: 'cult',
  },
  {
    id: 335984,
    title: 'Blade Runner 2049',
    poster_path: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    backdrop_path: '/ilRyASDvt7vS92197q20uO5nN6a.jpg',
    vote_average: 8.0,
    release_date: '2017-10-06',
    overview:
      'Thirty years after the events of the first film, a new blade runner, LAPD Officer K, unearths a long-buried secret that has the potential to plunge what’s left of society into chaos.',
    genres: [
      { id: 878, name: 'Sci-Fi' },
      { id: 9648, name: 'Mystery' },
    ],
    category: 'cult',
  },
  {
    id: 496243,
    title: 'Parasite',
    poster_path: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    backdrop_path: '/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg',
    vote_average: 8.5,
    release_date: '2019-10-11',
    overview:
      'All unemployed, Ki-taek’s family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.',
    genres: [
      { id: 35, name: 'Comedy' },
      { id: 53, name: 'Thriller' },
      { id: 18, name: 'Drama' },
    ],
    category: 'cult',
  },
  {
    id: 155,
    title: 'The Dark Knight',
    poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    backdrop_path: '/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg',
    vote_average: 8.5,
    release_date: '2008-07-18',
    overview:
      'Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets.',
    genres: [
      { id: 18, name: 'Drama' },
      { id: 28, name: 'Action' },
      { id: 80, name: 'Crime' },
    ],
    category: 'cult',
  },
  {
    id: 680,
    title: 'Pulp Fiction',
    poster_path: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
    backdrop_path: '/suaEOtk1N1sgg2MTM7oZd2cfVp3.jpg',
    vote_average: 8.5,
    release_date: '1994-10-14',
    overview:
      'A burger-loving hit man, his philosophical partner, a drug-addled gangster’s moll and a washed-up boxer converge in four tales of violence and redemption.',
    genres: [
      { id: 53, name: 'Thriller' },
      { id: 80, name: 'Crime' },
    ],
    category: 'cult',
  },
  {
    id: 129,
    title: 'Spirited Away',
    poster_path: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
    backdrop_path: '/mSDmvTK2e56XF9397G7wBkyHk1R.jpg',
    vote_average: 8.5,
    release_date: '2001-07-20',
    overview:
      'A young girl, Chihiro, becomes trapped in a strange new world of spirits. When her parents undergo a mysterious transformation, she must call upon the courage she never knew she had to free her family.',
    genres: [
      { id: 16, name: 'Animation' },
      { id: 10751, name: 'Family' },
      { id: 14, name: 'Fantasy' },
    ],
    category: 'cult',
  },
  {
    id: 550,
    title: 'Fight Club',
    poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    backdrop_path: '/hZkgoQYus5vegHoetLkCJzb17zJ.jpg',
    vote_average: 8.4,
    release_date: '1999-10-15',
    overview:
      'A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy.',
    genres: [
      { id: 18, name: 'Drama' },
    ],
    category: 'cult',
  },
];

const TMDB_DEFAULT_KEY = '13bcc74d628998142ed24057c461d6a8';

export async function getTrendingMoviesLive(): Promise<CuratedMovie[]> {
  try {
    const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || TMDB_DEFAULT_KEY;
    const TMDB_TOKEN = process.env.TMDB_TOKEN;

    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const query = new URLSearchParams();
    if (!TMDB_TOKEN && TMDB_API_KEY) {
      query.set('api_key', TMDB_API_KEY);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(
      `https://api.themoviedb.org/3/trending/movie/week?${query.toString()}`,
      {
        headers,
        signal: controller.signal,
        next: { revalidate: 1800 },
      }
    ).catch(() => null);

    clearTimeout(timeout);

    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((m: any) => ({
          id: m.id,
          title: m.title,
          poster_path: m.poster_path,
          backdrop_path: m.backdrop_path,
          vote_average: m.vote_average || 7.5,
          release_date: m.release_date || '',
          overview: m.overview || '',
          genres: m.genre_ids ? [{ id: m.genre_ids[0], name: 'Movie' }] : [],
          category: 'trending',
        }));
      }
    }
  } catch {}

  // Instant zero-failure fallback to curated rich library
  return CURATED_MOVIES;
}

export async function getNowPlayingMoviesLive(): Promise<CuratedMovie[]> {
  try {
    const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || TMDB_DEFAULT_KEY;
    const TMDB_TOKEN = process.env.TMDB_TOKEN;

    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const query = new URLSearchParams();
    if (!TMDB_TOKEN && TMDB_API_KEY) {
      query.set('api_key', TMDB_API_KEY);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(
      `https://api.themoviedb.org/3/movie/now_playing?${query.toString()}`,
      {
        headers,
        signal: controller.signal,
        next: { revalidate: 1800 },
      }
    ).catch(() => null);

    clearTimeout(timeout);

    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((m: any) => ({
          id: m.id,
          title: m.title,
          poster_path: m.poster_path,
          backdrop_path: m.backdrop_path,
          vote_average: m.vote_average || 7.2,
          release_date: m.release_date || '',
          overview: m.overview || '',
          genres: m.genre_ids ? [{ id: m.genre_ids[0], name: 'In Theaters' }] : [],
          category: 'now_playing',
        }));
      }
    }
  } catch {}

  return CURATED_MOVIES.filter(
    (m) => m.category === 'now_playing' || m.category === 'trending'
  );
}

export async function getRecommendedMoviesLive(): Promise<CuratedMovie[]> {
  try {
    const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || TMDB_DEFAULT_KEY;
    const TMDB_TOKEN = process.env.TMDB_TOKEN;

    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const query = new URLSearchParams();
    if (!TMDB_TOKEN && TMDB_API_KEY) {
      query.set('api_key', TMDB_API_KEY);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(
      `https://api.themoviedb.org/3/movie/top_rated?${query.toString()}`,
      {
        headers,
        signal: controller.signal,
        next: { revalidate: 3600 },
      }
    ).catch(() => null);

    clearTimeout(timeout);

    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((m: any) => ({
          id: m.id,
          title: m.title,
          poster_path: m.poster_path,
          backdrop_path: m.backdrop_path,
          vote_average: m.vote_average || 8.4,
          release_date: m.release_date || '',
          overview: m.overview || '',
          genres: m.genre_ids ? [{ id: m.genre_ids[0], name: 'Classic' }] : [],
          category: 'cult',
        }));
      }
    }
  } catch {}

  return CURATED_MOVIES.filter((m) => m.category === 'cult' || m.category === 'recommended');
}

