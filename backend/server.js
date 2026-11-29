const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const axiosOriginal = require('axios');
const cacheStore = new Map();
const CACHE_TTL = 3600 * 1000; // 1 hour

const axios = {
  ...axiosOriginal,
  get: async (url, config = {}) => {
    if (url.includes('api.tmdb.org') || url.includes('omdbapi.com')) {
      const cacheKey = JSON.stringify({ url, params: config.params || {} });
      const cached = cacheStore.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
        return { data: cached.data };
      }
      const response = await axiosOriginal.get(url, config);
      cacheStore.set(cacheKey, {
        data: response.data,
        timestamp: Date.now()
      });
      return response;
    }
    return axiosOriginal.get(url, config);
  },
  post: axiosOriginal.post,
  delete: axiosOriginal.delete,
  put: axiosOriginal.put,
};
const cheerio = require('cheerio');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const auth = require('./middleware/auth');
const Collection = require('./models/Collection');
const EntertainmentLog = require('./models/EntertainmentLog');
const Person = require('./models/Person');

const JWT_SECRET = process.env.JWT_SECRET || 'cultpop_secret_key_123';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// TMDB API Base URL
const TMDB_BASE_URL = 'https://api.tmdb.org/3';

// Determine if we have a valid TMDB token to use live data
const USE_LIVE_API = !!(process.env.TMDB_TOKEN && process.env.TMDB_TOKEN !== 'your_tmdb_token_here');

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_MOVIES = [
  { id: 27205, title: "Inception", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg", backdrop_path: "/s3TBrRGB1iav7gFOCNx3H31MoES.jpg", vote_average: 8.8, release_date: "2010-07-15", overview: "A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.", runtime: 148, genres: [{ id: 28, name: "Action" }, { id: 878, name: "Sci-Fi" }], imdb_id: "tt1375666" },
  { id: 157336, title: "Interstellar", poster_path: "/gEU2QlsUUQZnSn4NbsmBlzCCzc.jpg", backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg", vote_average: 8.6, release_date: "2014-11-05", overview: "Explorers travel through a wormhole in space in an attempt to ensure humanity's survival.", runtime: 169, genres: [{ id: 18, name: "Drama" }, { id: 878, name: "Sci-Fi" }], imdb_id: "tt0816692" },
  { id: 155, title: "The Dark Knight", poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop_path: "/hqkIcbrOHL86UncnHIsHVcVqzGm.jpg", vote_average: 9.0, release_date: "2008-07-16", overview: "Batman sets out to dismantle the remaining criminal organizations that plague Gotham City.", runtime: 152, genres: [{ id: 28, name: "Action" }, { id: 18, name: "Drama" }, { id: 80, name: "Crime" }], imdb_id: "tt0468569" },
  { id: 438631, title: "Dune", poster_path: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", backdrop_path: "/iopYFB1b6Bh7FWZh3onQhph1CZY.jpg", vote_average: 7.9, release_date: "2021-09-15", overview: "Paul Atreides must travel to the most dangerous planet in the universe to ensure the future of his family and his people.", runtime: 155, genres: [{ id: 878, name: "Sci-Fi" }, { id: 12, name: "Adventure" }], imdb_id: "tt1161736" },
  { id: 335984, title: "Blade Runner 2049", poster_path: "/gajva2L0rIGDWE4SyB6RoIGK7Ed.jpg", backdrop_path: "/ilRyazdMJwN3HJLZ3MuGmtLSgEO.jpg", vote_average: 8.1, release_date: "2017-10-04", overview: "Thirty years after the events of the first film, a new blade runner unearths a long-buried secret.", runtime: 164, genres: [{ id: 878, name: "Sci-Fi" }, { id: 18, name: "Drama" }], imdb_id: "tt1856108" },
  { id: 872585, title: "Oppenheimer", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpkh7ysa0GnmYs76XFT4vW.jpg", vote_average: 8.1, release_date: "2023-07-19", overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.", runtime: 181, genres: [{ id: 18, name: "Drama" }, { id: 36, name: "History" }], imdb_id: "tt15398776" },
  { id: 603692, title: "John Wick: Chapter 4", poster_path: "/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg", backdrop_path: "/1inZm0xxXrpRfN0LxwE2zvIvvyY.jpg", vote_average: 7.7, release_date: "2023-03-22", overview: "John Wick uncovers a path to defeating The High Table. But before he can earn his freedom, Wick must face off against a new enemy.", runtime: 169, genres: [{ id: 28, name: "Action" }, { id: 53, name: "Thriller" }], imdb_id: "tt10366206" },
  { id: 569094, title: "Spider-Man: Across the Spider-Verse", poster_path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", backdrop_path: "/nGxUxi3PcUFRB7DvuhpbKB4AkKj.jpg", vote_average: 8.7, release_date: "2023-05-31", overview: "Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People.", runtime: 140, genres: [{ id: 16, name: "Animation" }, { id: 28, name: "Action" }, { id: 12, name: "Adventure" }], imdb_id: "tt9362722" },
  { id: 641, title: "2001: A Space Odyssey", poster_path: "/ve72VxNqjGM69Uky4WTo2bK6rfq.jpg", backdrop_path: "/rSd3nMbpq2exaIer8FdHPj3ngmq.jpg", vote_average: 8.3, release_date: "1968-04-02", overview: "An evolution of mankind from the first uses of tools to the first journey to Jupiter.", runtime: 149, genres: [{ id: 878, name: "Sci-Fi" }, { id: 9648, name: "Mystery" }], imdb_id: "tt0062622" },
  { id: 129, title: "Spirited Away", poster_path: "/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg", backdrop_path: "/Ab8mkHmkYADjU7wQiOkia9BzGvS.jpg", vote_average: 8.5, release_date: "2001-07-20", overview: "During her family's move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods and monsters.", runtime: 125, genres: [{ id: 16, name: "Animation" }, { id: 10751, name: "Family" }, { id: 14, name: "Fantasy" }], imdb_id: "tt0245429" },
  { id: 24428, title: "The Avengers", poster_path: "/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg", backdrop_path: "/9BBTo108OUb6oi4vWRB1kzqWMi5.jpg", vote_average: 7.7, release_date: "2012-04-25", overview: "Earth's mightiest heroes must come together and learn to fight as a team.", runtime: 143, genres: [{ id: 28, name: "Action" }, { id: 12, name: "Adventure" }, { id: 878, name: "Sci-Fi" }], imdb_id: "tt0848228" },
  { id: 475557, title: "Joker", poster_path: "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg", backdrop_path: "/f5F4cRhQdUbyVbB5lTNCwURLTTa.jpg", vote_average: 8.2, release_date: "2019-10-02", overview: "A mentally troubled stand-up comedian embarks on a downward spiral that leads to the creation of an iconic villain.", runtime: 122, genres: [{ id: 80, name: "Crime" }, { id: 18, name: "Drama" }, { id: 53, name: "Thriller" }], imdb_id: "tt7286456" },
];

// ─── Routes ───────────────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({ status: 'CultPop Backend is running', mode: USE_LIVE_API ? 'live' : 'mock' });
});

// New Weekly Releases — MUST be before /api/movies/:id to avoid Express matching 'new-releases' as an ID
app.get('/api/movies/new-releases', async (req, res) => {
  if (!USE_LIVE_API) {
    const sorted = [...MOCK_MOVIES].sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime());
    return res.json({ results: sorted });
  }
  try {
    const page = req.query.page || 1;

    // Date math in IST (+5.5 hours)
    const today = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istToday = new Date(today.getTime() + istOffset);
    const formatDate = (date) => date.toISOString().split('T')[0];

    const lte = formatDate(istToday);
    const gteDate = new Date(istToday.getTime() - (7 * 24 * 60 * 60 * 1000));
    const gte = formatDate(gteDate);

    const response = await axios.get(`${TMDB_BASE_URL}/discover/movie`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
      params: {
        region: 'IN',
        with_release_type: '2|3',
        'primary_release_date.gte': gte,
        'primary_release_date.lte': lte,
        page: page
      }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB discover/new-releases error: ${error.message}`);
    res.json({ results: [] });
  }
});

// Trending Movies (Global & Regional Blend)
app.get('/api/movies/trending', async (req, res) => {
  if (!USE_LIVE_API) {
    return res.json({ results: MOCK_MOVIES, source: 'mock' });
  }
  try {
    const page = req.query.page || 1;
    const [globalRes, regionalRes] = await Promise.all([
      axios.get(`${TMDB_BASE_URL}/trending/movie/week`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
        params: { page }
      }),
      axios.get(`${TMDB_BASE_URL}/discover/movie`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
        params: {
          region: 'IN',
          with_original_language: 'hi|gu|ta|te|ml',
          sort_by: 'popularity.desc',
          page
        }
      })
    ]);

    const globalMovies = globalRes.data.results || [];
    const regionalMovies = regionalRes.data.results || [];

    const blended = [];
    const maxLen = Math.max(globalMovies.length, regionalMovies.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < globalMovies.length) blended.push(globalMovies[i]);
      if (i < regionalMovies.length) blended.push(regionalMovies[i]);
    }

    res.json({
      page: globalRes.data.page,
      results: blended,
      total_pages: Math.max(globalRes.data.total_pages || 1, regionalRes.data.total_pages || 1),
      total_results: (globalRes.data.total_results || 0) + (regionalRes.data.total_results || 0)
    });
  } catch (error) {
    console.error(`TMDB trending error: ${error.message} — falling back to mock data`);
    res.json({ results: MOCK_MOVIES, source: 'mock' });
  }
});

// Now Playing Movies (Theatrical & Premiere Hits)
app.get(['/api/movies/now-playing', '/api/movies/now_playing'], async (req, res) => {
  if (!USE_LIVE_API) {
    return res.json({ results: MOCK_MOVIES, source: 'mock' });
  }
  try {
    const page = req.query.page || 1;
    const response = await axios.get(`${TMDB_BASE_URL}/movie/now_playing`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
      params: {
        page,
        region: 'IN'
      }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB now_playing error: ${error.message} — falling back to mock data`);
    res.json({ results: MOCK_MOVIES, source: 'mock' });
  }
});

// ─── Poster Genre Affinity Engine ─────────────────────────────────────────────

// Maps TMDB genre IDs to visual archetype keywords that inform poster selection.
// TMDB doesn't tag individual posters by content, so we use vote_count as the
// quality signal: high vote_count = widely-seen, likely a canonical artwork.
// For matched genres, we prefer textless posters (iso_639_1 === null) for
// cinematic quality, then fall back to en posters, then any poster.
const GENRE_POSTER_PREFERENCE = {
  28:    'action',      // Action
  12:    'adventure',   // Adventure
  16:    'animation',   // Animation
  35:    'comedy',      // Comedy
  80:    'crime',       // Crime
  99:    'documentary', // Documentary
  18:    'drama',       // Drama
  10751: 'family',      // Family
  14:    'fantasy',     // Fantasy
  36:    'history',     // History
  27:    'horror',      // Horror
  10402: 'music',       // Music
  9648:  'mystery',     // Mystery
  10749: 'romance',     // Romance
  878:   'scifi',       // Science Fiction
  10770: 'tvmovie',     // TV Movie
  53:    'thriller',    // Thriller
  10752: 'war',         // War
  37:    'western',     // Western
};

/**
 * Selects the best poster for a movie given the user's top genre affinity.
 *
 * Strategy:
 * 1. If user has a top genre AND the movie shares that genre:
 *    → Prefer textless (null language) high-voted posters — cinematic quality
 *    → Fall back to English high-voted posters
 * 2. Otherwise (no auth / genre mismatch):
 *    → Pick the globally highest vote_count poster (crowd-confirmed best artwork)
 * 3. Final fallback: first poster in list, then the original poster_path.
 *
 * @param {Array}  posters        - Array of TMDB poster objects
 * @param {Array}  movieGenres    - Array of { id, name } genre objects for this movie
 * @param {string|null} topGenreId - The user's most-watched genre id (as string)
 * @param {string} fallbackPosterPath - The default poster_path from TMDB details
 * @returns {string} - The winning file_path for the selected poster
 */
const selectPosterByGenreAffinity = (posters, movieGenres, topGenreId, fallbackPosterPath) => {
  if (!posters || posters.length === 0) return fallbackPosterPath;
  if (posters.length === 1) return posters[0].file_path;

  const movieGenreIds = new Set((movieGenres || []).map(g => String(g.id)));
  const userSharesGenre = topGenreId && movieGenreIds.has(String(topGenreId));

  if (userSharesGenre) {
    // Tier 1: textless (null language) poster with highest vote_count
    const textlessPosters = posters.filter(p => p.iso_639_1 === null);
    if (textlessPosters.length > 0) {
      return textlessPosters.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))[0].file_path;
    }
    // Tier 2: English poster with highest vote_count
    const enPosters = posters.filter(p => p.iso_639_1 === 'en');
    if (enPosters.length > 0) {
      return enPosters.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))[0].file_path;
    }
  }

  // Default: globally highest vote_count poster (best crowd-approved artwork)
  const sorted = [...posters].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
  return sorted[0].file_path || fallbackPosterPath;
};

// Unified Movie Details Fetcher with Theatrical Override Logic
// topGenreId: optional TMDB genre id string derived from user's genreAffinities map
const getUnifiedMovieDetails = async (movieId, topGenreId = null) => {
  const [detailsRes, providersRes] = await Promise.all([
    axios.get(`${TMDB_BASE_URL}/movie/${movieId}`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
      params: { 
        append_to_response: 'credits,videos,images,release_dates,similar',
        include_image_language: 'en,hi,null'
      }
    }),
    axios.get(`${TMDB_BASE_URL}/movie/${movieId}/watch/providers`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    }).catch(err => {
      console.warn(`Watch providers failed to fetch for movie ${movieId}: ${err.message}`);
      return { data: { results: {} } };
    })
  ]);

  const movie = detailsRes.data;
  const providersData = providersRes.data.results || {};
  const inProviders = providersData.IN || {};

  // OMDb Fusion: Query OMDb API using the imdb_id to fetch precise ratings
  let omdbRatings = { imdbRating: 'N/A', rottenTomatoes: 'N/A', rated: 'N/A' };
  if (movie.imdb_id) {
    try {
      const omdbRes = await axios.get(`http://www.omdbapi.com/?i=${movie.imdb_id}&apikey=${process.env.OMDB_API_KEY}&tomatoes=true`);
      const omdbData = omdbRes.data;
      if (omdbData && omdbData.Response === 'True') {
        const rt = (omdbData.Ratings || []).find(r => r.Source === 'Rotten Tomatoes');
        omdbRatings = {
          imdbRating: omdbData.imdbRating || 'N/A',
          rottenTomatoes: rt ? rt.Value : 'N/A',
          rated: omdbData.Rated || 'N/A'
        };
      }
    } catch (e) {
      console.error(`OMDb fetch error for ${movie.imdb_id}: ${e.message}`);
    }
  }

  // Dynamic Poster Engine: Select best artwork using genre affinity (or highest vote_count fallback)
  const allPosters = movie.images?.posters || [];
  const selectedPoster = selectPosterByGenreAffinity(
    allPosters,
    movie.genres || [],
    topGenreId,
    movie.poster_path
  );

  // Extract Indian Release Date & Age Rating
  let indianReleaseDate = movie.release_date;
  let ageRating = 'N/A';
  if (movie.release_dates && movie.release_dates.results) {
    const inReleaseInfo = movie.release_dates.results.find(r => r.iso_3166_1 === 'IN');
    if (inReleaseInfo && inReleaseInfo.release_dates && inReleaseInfo.release_dates.length > 0) {
      const theatrical = inReleaseInfo.release_dates.find(d => d.type === 3 || d.type === 2);
      indianReleaseDate = theatrical ? theatrical.release_date : inReleaseInfo.release_dates[0].release_date;
      
      const certObj = inReleaseInfo.release_dates.find(d => d.certification);
      if (certObj) {
        ageRating = certObj.certification;
      }
    }
    
    if (ageRating === 'N/A') {
      const usReleaseInfo = movie.release_dates.results.find(r => r.iso_3166_1 === 'US');
      if (usReleaseInfo && usReleaseInfo.release_dates) {
        const certObj = usReleaseInfo.release_dates.find(d => d.certification);
        if (certObj) {
          ageRating = certObj.certification;
        }
      }
    }
  }

  // Calculate difference relative to today's date
  let inTheaters = false;
  if (indianReleaseDate) {
    const relDate = new Date(indianReleaseDate);
    const today = new Date();
    const diffTime = today.getTime() - relDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    // Released in last 45 days or in the future
    if (diffDays >= -30 && diffDays <= 45) {
      inTheaters = true;
    }
  }

  // Map JustWatch providers helper
  const mapProvider = (p) => ({
    name: p.provider_name,
    icon: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
    url: `https://www.justwatch.com/in/search?q=${encodeURIComponent(movie.title)}`,
    type: 'stream'
  });

  let flatrate = (inProviders.flatrate || []).map(mapProvider);
  let buy = (inProviders.buy || []).map(mapProvider);
  let rent = (inProviders.rent || []).map(mapProvider);

  if (inTheaters) {
    // Construct DuckDuckGo !ducky redirect query to instantly find and redirect to the exact BookMyShow and Zomato District links for Vadodara
    const bmsUrl = `https://duckduckgo.com/?q=%21ducky+site%3Ain.bookmyshow.com%2Fmovies%2Fvadodara%2F+${encodeURIComponent(movie.title)}`;
    const distUrl = `https://duckduckgo.com/?q=%21ducky+site%3Adistrict.in%2Fmovies%2F+${encodeURIComponent(movie.title + ' vadodara')}`;
    flatrate = [
      {
        name: 'BookMyShow',
        icon: '/logos/bookmyshow.svg',
        url: bmsUrl,
        type: 'stream'
      },
      {
        name: 'District',
        icon: '/logos/district.svg',
        url: distUrl,
        type: 'stream'
      }
    ];
    buy = [];
    rent = [];
  }

  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    poster_path: selectedPoster || movie.poster_path,
    backdrop_path: movie.backdrop_path,
    release_date: indianReleaseDate || movie.release_date,
    runtime: movie.runtime,
    vote_average: movie.vote_average,
    genres: movie.genres || [],
    imdbRating: omdbRatings.imdbRating,
    rottenTomatoes: omdbRatings.rottenTomatoes,
    ageRating: omdbRatings.rated && omdbRatings.rated !== 'N/A' ? omdbRatings.rated : ageRating,
    credits: {
      cast: (movie.credits?.cast || []).slice(0, 10).map(c => ({
        id: c.id,
        name: c.name,
        character: c.character,
        profile_path: c.profile_path
      })),
      crew: (movie.credits?.crew || []).filter(c => c.job === 'Director').map(c => ({
        id: c.id,
        name: c.name,
        job: c.job
      }))
    },
    videos: (movie.videos?.results || []).filter(v => v.type === 'Trailer' && v.site === 'YouTube').slice(0, 3),
    watch_providers: {
      inTheaters,
      flatrate,
      buy,
      rent
    }
  };
};

// Movie Details by ID (Unified endpoint)
// Accepts optional Authorization header — if valid JWT, personalises poster via genre affinity.
app.get('/api/movies/:id', async (req, res) => {
  const { id } = req.params;

  const mockMovie = MOCK_MOVIES.find(m => m.id === parseInt(id));

  if (!USE_LIVE_API) {
    if (mockMovie) return res.json({ ...mockMovie, watch_providers: { inTheaters: false, flatrate: [], buy: [], rent: [] }, source: 'mock' });
    return res.status(404).json({ error: 'Movie not found in mock data' });
  }

  // Optional auth: derive topGenreId from user's watch history for poster personalisation
  let topGenreId = null;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select('genreAffinities');
      if (user && user.genreAffinities && user.genreAffinities.size > 0) {
        // Find the genre with the highest watch count
        let maxCount = 0;
        user.genreAffinities.forEach((count, genreId) => {
          if (count > maxCount) {
            maxCount = count;
            topGenreId = genreId;
          }
        });
      }
    } catch {
      // Token invalid/expired — proceed without personalisation (no error response)
      topGenreId = null;
    }
  }

  try {
    const data = await getUnifiedMovieDetails(id, topGenreId);
    res.json(data);
  } catch (error) {
    console.error(`TMDB unified details movie ${id} error: ${error.message}`);
    if (mockMovie) return res.json({ ...mockMovie, watch_providers: { inTheaters: false, flatrate: [], buy: [], rent: [] }, source: 'mock' });
    res.status(404).json({ error: 'Movie not found' });
  }
});

// Movie Credits (Cast & Crew)
app.get('/api/movies/:id/credits', async (req, res) => {
  const { id } = req.params;
  const mockMovie = MOCK_MOVIES.find(m => m.id === parseInt(id));
  
  if (!USE_LIVE_API || (mockMovie && !process.env.TMDB_TOKEN)) {
    const mockCast = [
      { name: "Leonardo DiCaprio", character: "Cobb", profile_path: "/wo2hJv01v5tZmh4nyq4Mix6urZs.jpg" },
      { name: "Joseph Gordon-Levitt", character: "Arthur", profile_path: "/dhv9ns31w1cT5UmT5as9794E7tO.jpg" },
      { name: "Elliot Page", character: "Ariadne", profile_path: "/tpNi96X0S7v8B7qfX9X7Q7Gk0a.jpg" },
      { name: "Tom Hardy", character: "Eames", profile_path: "/nZGyV2r5VdG1s6zS1wS1G0k0h8z.jpg" }
    ];
    return res.json({ cast: mockCast, crew: [{ name: "Christopher Nolan", job: "Director" }] });
  }

  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/${id}/credits`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB movie credits error: ${error.message}`);
    res.json({ cast: [], crew: [] });
  }
});

// Movie Recommendations
app.get('/api/movies/:id/recommendations', async (req, res) => {
  const { id } = req.params;

  if (!USE_LIVE_API) {
    const filtered = MOCK_MOVIES.filter(m => m.id !== parseInt(id));
    const recommendations = filtered.sort(() => Math.random() - 0.5).slice(0, 4);
    return res.json({ results: recommendations });
  }

  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/${id}/recommendations`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB recommendations error: ${error.message}`);
    res.json({ results: [] });
  }
});

// Movie Videos (Trailers)
app.get('/api/movies/:id/videos', async (req, res) => {
  const { id } = req.params;
  const mockMovie = MOCK_MOVIES.find(m => m.id === parseInt(id));

  if (!USE_LIVE_API || (mockMovie && !process.env.TMDB_TOKEN)) {
    return res.json({ results: [{ key: 'dQw4w9WgXcQ', site: 'YouTube', type: 'Trailer' }] });
  }

  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/${id}/videos`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB videos error: ${error.message}`);
    res.json({ results: [] });
  }
});

// Actor Profile, Filmography & Social Media Links
app.get('/api/person/:id', async (req, res) => {
  const { id } = req.params;

  if (!USE_LIVE_API) {
    return res.json({
      name: "Leonardo DiCaprio",
      biography: "Leonardo Wilhelm DiCaprio is an American actor, film producer, and environmentalist. Known for his work in biopics and period films, he is the recipient of numerous accolades.",
      profile_path: "/wo2hJv01v5tZmh4nyq4Mix6urZs.jpg",
      external_ids: { instagram_id: "leonardodicaprio", twitter_id: "LeoDiCaprio", facebook_id: "LeonardoDiCaprio" },
      movie_credits: {
        cast: [
          { id: 27205, title: "Inception", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg" },
          { id: 157336, title: "Interstellar", poster_path: "/gEU2QlsUUQZnSn4NbsmBlzCCzc.jpg" }
        ]
      }
    });
  }

  try {
    const [personRes, extRes, creditsRes] = await Promise.all([
      axios.get(`${TMDB_BASE_URL}/person/${id}`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
      }),
      axios.get(`${TMDB_BASE_URL}/person/${id}/external_ids`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
      }),
      axios.get(`${TMDB_BASE_URL}/person/${id}/combined_credits`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
      })
    ]);

    // Normalize combined credits cast items (movies have title/release_date, TV shows have name/first_air_date)
    const normalizedCast = (creditsRes.data?.cast || []).map(item => ({
      ...item,
      title: item.title || item.name,
      release_date: item.release_date || item.first_air_date,
      isTv: item.media_type === 'tv'
    }));

    res.json({
      ...personRes.data,
      external_ids: extRes.data,
      movie_credits: {
        ...creditsRes.data,
        cast: normalizedCast
      }
    });
  } catch (error) {
    console.error(`TMDB person details error: ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch person details' });
  }
});


// Search Movies + TV Series (multi-search)
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.json({ results: [] });

  if (!USE_LIVE_API) {
    const results = MOCK_MOVIES.filter(m =>
      m.title.toLowerCase().includes(q.toLowerCase())
    );
    return res.json({ results, source: 'mock' });
  }

  try {
    // Use multi search to get both movies and TV series
    const response = await axios.get(`${TMDB_BASE_URL}/search/multi`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
      params: { query: q, include_adult: false }
    });

    // Normalize TV shows to movie-like shape so frontend cards work
    const normalized = (response.data.results || [])
      .filter(item => item.media_type === 'movie' || item.media_type === 'tv')
      .map(item => ({
        ...item,
        title: item.title || item.name,
        release_date: item.release_date || item.first_air_date,
        media_type: item.media_type,
        // Flag TV for routing
        isTv: item.media_type === 'tv'
      }));

    res.json({ results: normalized });
  } catch (error) {
    console.error(`TMDB multi-search error: ${error.message}`);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Trending TV Series
app.get('/api/tv/trending', async (req, res) => {
  if (!USE_LIVE_API) {
    return res.json({ results: [], source: 'mock' });
  }
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/trending/tv/week`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    // Normalize TV fields
    const normalized = (response.data.results || []).map(item => ({
      ...item,
      title: item.name,
      release_date: item.first_air_date,
      isTv: true
    }));
    res.json({ results: normalized });
  } catch (error) {
    console.error(`TMDB TV trending error: ${error.message}`);
    res.json({ results: [] });
  }
});

// TV Show Credits — MUST be before /api/tv/:id
app.get('/api/tv/:id/credits', async (req, res) => {
  const { id } = req.params;
  if (!USE_LIVE_API) return res.json({ cast: [], crew: [] });
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${id}/credits`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB TV credits error: ${error.message}`);
    res.json({ cast: [], crew: [] });
  }
});

// TV Show Videos (Trailers) — MUST be before /api/tv/:id
app.get('/api/tv/:id/videos', async (req, res) => {
  const { id } = req.params;
  if (!USE_LIVE_API) return res.json({ results: [] });
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${id}/videos`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB TV videos error: ${error.message}`);
    res.json({ results: [] });
  }
});

// TV Show Details — keep AFTER sub-routes above
app.get('/api/tv/:id', async (req, res) => {
  const { id } = req.params;
  if (!USE_LIVE_API) {
    return res.status(404).json({ error: 'TV show not found in mock data' });
  }
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${id}`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
    });
    const data = response.data;
    res.json({
      ...data,
      title: data.name,
      release_date: data.first_air_date,
      isTv: true
    });
  } catch (error) {
    console.error(`TMDB TV show ${id} error: ${error.message}`);
    res.status(404).json({ error: 'TV show not found' });
  }
});


// Discover movies by genre
app.get('/api/discover', async (req, res) => {
  const { genre } = req.query;
  if (!genre) return res.json({ results: [] });

  if (!USE_LIVE_API) {
    // Filter mock movies containing matching genre IDs or names
    const genreId = parseInt(genre);
    const results = MOCK_MOVIES.filter(m =>
      m.genres && m.genres.some(g => g.id === genreId)
    );
    return res.json({ results });
  }

  try {
    const response = await axios.get(`${TMDB_BASE_URL}/discover/movie`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
      params: { with_genres: genre, include_adult: false, sort_by: 'popularity.desc' }
    });
    res.json(response.data);
  } catch (error) {
    console.error(`TMDB discover genre error: ${error.message}`);
    res.status(500).json({ error: 'Discovery failed' });
  }
});

// ─── Auth Routes ──────────────────────────────────────────────────────────────

// Sign Up
app.post('/api/auth/signup', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    // Check if user already exists
    let user = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (user) {
      return res.status(400).json({ error: 'User with this email or username already exists' });
    }

    const isFirstUser = (await User.countDocuments()) === 0;

    user = new User({
      username,
      email,
      password,
      role: isFirstUser || username.includes('admin') ? 'admin' : 'user'
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    // Create JWT
    const payload = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    jwt.sign(
      payload,
      JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) throw err;
        res.status(201).json({
          token,
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role || 'user',
            isBanned: !!user.isBanned,
            avatar: user.username[0].toUpperCase()
          }
        });
      }
    );
  } catch (error) {
    console.error('Signup error:', error.message);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body; // Can login with username or email
  if (!username || !password) {
    return res.status(400).json({ error: 'Username/email and password are required' });
  }

  try {
    // Find user by username or email
    const user = await User.findOne({
      $or: [
        { username: username },
        { email: username.toLowerCase() }
      ]
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Create JWT
    const payload = {
      id: user._id,
      username: user.username,
      email: user.email
    };

    jwt.sign(
      payload,
      JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role || 'user',
            isBanned: !!user.isBanned,
            avatar: user.username[0].toUpperCase()
          }
        });
      }
    );
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Google OAuth Login/Signup
app.post('/api/auth/google', async (req, res) => {
  const { email, name } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Email and name are required' });
  }

  try {
    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create new user with random password
      const crypto = require('crypto');
      const randomPassword = crypto.randomBytes(16).toString('hex');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      // Generate a unique username if necessary (fallback to email prefix)
      let username = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || email.split('@')[0];
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        username = username + crypto.randomBytes(3).toString('hex');
      }

      const isFirstUser = (await User.countDocuments()) === 0;

      user = new User({
        username,
        email,
        password: hashedPassword,
        role: isFirstUser || username.includes('admin') ? 'admin' : 'user'
      });
      await user.save();
    }

    // Create JWT
    const payload = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role || 'user'
    };

    jwt.sign(
      payload,
      JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role || 'user',
            isBanned: !!user.isBanned,
            avatar: user.username[0].toUpperCase()
          }
        });
      }
    );
  } catch (error) {
    console.error('Google Auth error:', error.message);
    res.status(500).json({ error: 'Server error during Google auth' });
  }
});

const admin = require('./middleware/admin');

// ─── Admin Panel Routes ───────────────────────────────────────────────────────

// Get Admin System Overview & Statistics
app.get('/api/admin/stats', auth, admin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalWatchlist = await Watchlist.countDocuments();
    const totalDiary = await Diary.countDocuments();
    const totalReviews = await Review.countDocuments();
    const totalCollections = await Collection.countDocuments();

    res.json({
      system: {
        status: 'Operational',
        mode: USE_LIVE_API ? 'LIVE' : 'MOCK',
        tmdbStatus: USE_LIVE_API ? 'Connected' : 'Mock Mode',
        igdbStatus: process.env.TWITCH_CLIENT_ID ? 'Configured' : 'Fallback Active',
        googleBooksStatus: 'Active',
        mongoConnected: mongoose.connection.readyState === 1
      },
      counts: {
        users: totalUsers,
        watchlist: totalWatchlist,
        diary: totalDiary,
        reviews: totalReviews,
        collections: totalCollections
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

// List all registered users
app.get('/api/admin/users', auth, admin, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Toggle user role (user <-> admin)
app.put('/api/admin/users/:id/role', auth, admin, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });
    targetUser.role = targetUser.role === 'admin' ? 'user' : 'admin';
    await targetUser.save();
    res.json({ success: true, role: targetUser.role });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

// Toggle user ban status
app.put('/api/admin/users/:id/status', auth, admin, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });
    targetUser.isBanned = !targetUser.isBanned;
    await targetUser.save();
    res.json({ success: true, isBanned: targetUser.isBanned });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Delete user
app.delete('/api/admin/users/:id', auth, admin, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Watchlist.deleteMany({ userId: req.params.id });
    await Diary.deleteMany({ userId: req.params.id });
    await Review.deleteMany({ userId: req.params.id });
    res.json({ success: true, message: 'User and user data deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Test API Endpoints
app.post('/api/admin/test-api', auth, admin, async (req, res) => {
  const { api } = req.body;
  try {
    if (api === 'tmdb') {
      const tmdbRes = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` }
      });
      return res.json({ status: 'OK', count: tmdbRes.data.results?.length || 0 });
    } else if (api === 'books') {
      const booksRes = await axios.get('https://www.googleapis.com/books/v1/volumes?q=dune');
      return res.json({ status: 'OK', count: booksRes.data.items?.length || 0 });
    } else if (api === 'music') {
      const musicRes = await axios.get('https://itunes.apple.com/search?term=daft+punk&entity=album');
      return res.json({ status: 'OK', count: musicRes.data.results?.length || 0 });
    }
    res.json({ status: 'OK', message: 'API tested successfully' });
  } catch (err) {
    res.status(500).json({ status: 'ERROR', message: err.message });
  }
});

const Watchlist = require('./models/Watchlist');

// ─── Watchlist Routes ─────────────────────────────────────────────────────────

// Get all watchlisted movies for authenticated user
// Get all watchlisted movies for authenticated user (supports listType query param)
app.get('/api/watchlist', auth, async (req, res) => {
  const listType = req.query.listType || 'watchlist';
  try {
    const list = await Watchlist.find({ userId: req.user.id, listType }).sort({ addedAt: -1 }).lean();
    res.json(list);
  } catch (error) {
    console.error('Error fetching watchlist:', error.message);
    res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

// Check if a movie is watchlisted by authenticated user
app.get('/api/watchlist/check/:movieId', auth, async (req, res) => {
  const { movieId } = req.params;
  const listType = req.query.listType || 'watchlist';
  try {
    const item = await Watchlist.findOne({ userId: req.user.id, movieId: parseInt(movieId), listType });
    res.json({ isWatchlisted: !!item });
  } catch (error) {
    res.status(500).json({ error: 'Database check failed' });
  }
});

// Add to watchlist for authenticated user
app.post('/api/watchlist', auth, async (req, res) => {
  const { movieId, title, poster_path, vote_average, release_date, listType } = req.body;
  if (!movieId || !title) {
    return res.status(400).json({ error: 'movieId and title are required' });
  }
  const type = listType || 'watchlist';
  try {
    let item = await Watchlist.findOne({ userId: req.user.id, movieId, listType: type });
    if (item) {
      return res.status(400).json({ error: `Movie already in ${type}` });
    }
    item = new Watchlist({
      userId: req.user.id,
      movieId,
      title,
      poster_path,
      vote_average,
      release_date,
      listType: type
    });
    await item.save();
    res.json({ success: true, item });
  } catch (error) {
    console.error('Error adding to watchlist:', error.message);
    res.status(500).json({ error: 'Failed to add to watchlist' });
  }
});

// Remove from watchlist for authenticated user
app.delete('/api/watchlist/:movieId', auth, async (req, res) => {
  const { movieId } = req.params;
  const listType = req.query.listType || 'watchlist';
  try {
    const result = await Watchlist.findOneAndDelete({ userId: req.user.id, movieId: parseInt(movieId), listType });
    if (!result) {
      return res.status(404).json({ error: `Movie not found in ${listType}` });
    }
    res.json({ success: true, message: `Removed from ${listType}` });
  } catch (error) {
    console.error('Error removing from watchlist:', error.message);
    res.status(500).json({ error: 'Failed to remove from watchlist' });
  }
});

// ─── Collection Routes ────────────────────────────────────────────────────────
// Get all collections of user
app.get('/api/collections', auth, async (req, res) => {
  try {
    const list = await Collection.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (error) {
    console.error('Error fetching collections:', error.message);
    res.status(500).json({ error: 'Failed to fetch collections' });
  }
});

// Create a collection
app.post('/api/collections', auth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Collection name is required' });
  try {
    const existing = await Collection.findOne({ userId: req.user.id, name: name.trim() });
    if (existing) return res.status(400).json({ error: 'A collection with this name already exists' });
    const col = new Collection({
      userId: req.user.id,
      name: name.trim(),
      description: description ? description.trim() : ''
    });
    await col.save();
    res.status(201).json(col);
  } catch (error) {
    console.error('Error creating collection:', error.message);
    res.status(500).json({ error: 'Failed to create collection' });
  }
});

// Delete a collection
app.delete('/api/collections/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await Collection.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!result) return res.status(404).json({ error: 'Collection not found' });
    res.json({ success: true, message: 'Collection deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete collection' });
  }
});

// Add movie to collection
app.post('/api/collections/:id/movies', auth, async (req, res) => {
  const { id } = req.params;
  const { movieId, title, poster_path } = req.body;
  if (!movieId || !title) return res.status(400).json({ error: 'movieId and title are required' });
  try {
    const col = await Collection.findOne({ _id: id, userId: req.user.id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });
    const exists = col.movies.some(m => m.movieId === parseInt(movieId));
    if (exists) return res.status(400).json({ error: 'Movie already in this collection' });
    col.movies.push({
      movieId: parseInt(movieId),
      title,
      poster_path
    });
    await col.save();
    res.json(col);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add movie to collection' });
  }
});

// Remove movie from collection
app.delete('/api/collections/:id/movies/:movieId', auth, async (req, res) => {
  const { id, movieId } = req.params;
  try {
    const col = await Collection.findOne({ _id: id, userId: req.user.id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });
    col.movies = col.movies.filter(m => m.movieId !== parseInt(movieId));
    await col.save();
    res.json(col);
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove movie from collection' });
  }
});

const Diary = require('./models/Diary');

// ─── Diary Routes ─────────────────────────────────────────────────────────────

// Get all diary movies (watched history) for authenticated user
app.get('/api/diary', auth, async (req, res) => {
  try {
    const list = await Diary.find({ userId: req.user.id }).sort({ watchedAt: -1 }).lean();
    res.json(list);
  } catch (error) {
    console.error('Error fetching diary:', error.message);
    res.status(500).json({ error: 'Failed to fetch diary log' });
  }
});

// Check if a movie is watched by authenticated user
app.get('/api/diary/check/:movieId', auth, async (req, res) => {
  const { movieId } = req.params;
  try {
    const item = await Diary.findOne({ userId: req.user.id, movieId: parseInt(movieId) });
    res.json({ isWatched: !!item, entry: item });
  } catch (error) {
    res.status(500).json({ error: 'Database check failed' });
  }
});

// Add or Update in diary log for authenticated user
// Also increments genreAffinities on the User document for poster personalisation
app.post('/api/diary', auth, async (req, res) => {
  const { movieId, title, poster_path, vote_average, release_date, userRating, reviewContent, genres } = req.body;
  if (!movieId || !title) {
    return res.status(400).json({ error: 'movieId and title are required' });
  }
  try {
    const idNum = parseInt(movieId);
    let item = await Diary.findOne({ userId: req.user.id, movieId: idNum });
    if (item) {
      // Updating existing diary entry — don't re-count genre affinities
      item.username = req.user.username;
      if (userRating !== undefined) item.userRating = userRating;
      if (reviewContent) item.reviewContent = reviewContent;
      item.watchedAt = new Date();
      await item.save();
      return res.json({ success: true, item, updated: true });
    }

    // New diary entry — store genres and update user's affinity map
    item = new Diary({
      userId: req.user.id,
      movieId: idNum,
      title,
      poster_path,
      vote_average: vote_average ? parseFloat(vote_average) : undefined,
      release_date,
      username: req.user.username,
      userRating,
      reviewContent,
      genres: Array.isArray(genres) ? genres : []
    });
    await item.save();

    // Atomically increment genre affinities: e.g. { "genreAffinities.28": 1, "genreAffinities.878": 1 }
    if (Array.isArray(genres) && genres.length > 0) {
      const genreIncrements = {};
      for (const g of genres) {
        if (g && g.id) {
          genreIncrements[`genreAffinities.${g.id}`] = 1;
        }
      }
      if (Object.keys(genreIncrements).length > 0) {
        await User.findByIdAndUpdate(req.user.id, { $inc: genreIncrements });
      }
    }

    res.json({ success: true, item });
  } catch (error) {
    console.error('Error saving to diary log:', error.message);
    res.status(500).json({ error: 'Failed to save to diary log' });
  }
});

// Remove from diary for authenticated user
app.delete('/api/diary/:movieId', auth, async (req, res) => {
  const { movieId } = req.params;
  try {
    const result = await Diary.findOneAndDelete({ userId: req.user.id, movieId: parseInt(movieId) });
    if (!result) {
      return res.status(404).json({ error: 'Movie not found in diary' });
    }
    res.json({ success: true, message: 'Removed from diary log' });
  } catch (error) {
    console.error('Error removing from diary:', error.message);
    res.status(500).json({ error: 'Failed to remove from diary log' });
  }
});

// Unified cross-media EntertainmentLog endpoints
app.get('/api/entertainment-logs', auth, async (req, res) => {
  try {
    const query = { userId: req.user.id };
    if (req.query.mediaType) {
      query.mediaType = String(req.query.mediaType);
    }
    const logs = await EntertainmentLog.find(query).sort({ loggedAt: -1 }).lean();
    res.json({ logs });
  } catch (error) {
    console.error('Error fetching entertainment logs:', error.message);
    res.status(500).json({ error: 'Failed to fetch entertainment logs' });
  }
});

app.post('/api/entertainment-logs', auth, async (req, res) => {
  const {
    mediaId,
    mediaType,
    title,
    subtitle,
    posterUrl,
    releaseYear,
    status,
    rating,
    review,
    isLiked,
    isRevisit,
    genres,
    externalIds,
  } = req.body;

  if (!mediaId || !mediaType || !title) {
    return res.status(400).json({ error: 'mediaId, mediaType, and title are required' });
  }

  try {
    const update = {
      title: String(title).trim(),
      subtitle: subtitle ? String(subtitle).trim() : '',
      posterUrl: posterUrl || '',
      releaseYear: releaseYear ? String(releaseYear) : '',
      status: status || 'completed',
      isLiked: Boolean(isLiked),
      isRevisit: Boolean(isRevisit),
      genres: Array.isArray(genres) ? genres.map((g) => (typeof g === 'string' ? g : g?.name)).filter(Boolean) : [],
      externalIds: externalIds && typeof externalIds === 'object' ? externalIds : {},
      loggedAt: new Date(),
    };
    if (typeof rating === 'number' && rating >= 0.5 && rating <= 5) {
      update.rating = rating;
    }
    if (typeof review === 'string') {
      update.review = review;
    }

    const log = await EntertainmentLog.findOneAndUpdate(
      { userId: req.user.id, mediaType: String(mediaType), mediaId: String(mediaId) },
      { $set: update, $setOnInsert: { userId: req.user.id, mediaType: String(mediaType), mediaId: String(mediaId) } },
      { new: true, upsert: true }
    );

    // Backwards-compatible dual-write to Diary for numeric movie IDs
    if (mediaType === 'movie' && /^\d+$/.test(String(mediaId))) {
      await Diary.findOneAndUpdate(
        { userId: req.user.id, movieId: parseInt(mediaId, 10) },
        {
          $set: {
            title: update.title,
            poster_path: update.posterUrl,
            release_date: update.releaseYear,
            username: req.user.username,
            ...(update.rating !== undefined ? { userRating: update.rating } : {}),
            ...(update.review !== undefined ? { reviewContent: update.review } : {}),
            watchedAt: update.loggedAt,
          },
          $setOnInsert: { userId: req.user.id, movieId: parseInt(mediaId, 10) },
        },
        { upsert: true }
      ).catch(() => {});
    }

    res.json({ success: true, log });
  } catch (error) {
    console.error('Error saving entertainment log:', error.message);
    res.status(500).json({ error: 'Failed to save entertainment log' });
  }
});

app.delete('/api/entertainment-logs/:mediaType/:mediaId', auth, async (req, res) => {
  const { mediaType, mediaId } = req.params;
  try {
    const deleted = await EntertainmentLog.findOneAndDelete({
      userId: req.user.id,
      mediaType: String(mediaType),
      mediaId: String(mediaId),
    });
    if (mediaType === 'movie' && /^\d+$/.test(String(mediaId))) {
      await Diary.findOneAndDelete({ userId: req.user.id, movieId: parseInt(mediaId, 10) }).catch(() => {});
    }
    if (!deleted) {
      return res.status(404).json({ error: 'Log entry not found' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting entertainment log:', error.message);
    res.status(500).json({ error: 'Failed to delete entertainment log' });
  }
});

// Get followed artists for authenticated user
app.get('/api/user/followed-artists', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('followedArtists');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ followedArtists: user.followedArtists || [] });
  } catch (error) {
    console.error('Error fetching followed artists:', error.message);
    res.status(500).json({ error: 'Failed to fetch followed artists' });
  }
});

// Follow an artist, director, composer, or crew member (idempotent, prevents duplicates)
app.post('/api/user/follow-artist', auth, async (req, res) => {
  const { id, name, role, profile_path } = req.body || {};
  if (!id || !name) {
    return res.status(400).json({ error: 'Artist id and name are required' });
  }
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const artistIdStr = String(id);
    const existingIdx = (user.followedArtists || []).findIndex(
      (a) => String(a.id) === artistIdStr
    );
    if (existingIdx === -1) {
      user.followedArtists.push({
        id: artistIdStr,
        name: String(name).trim(),
        role: role ? String(role).trim() : 'Artist',
        profile_path: profile_path ? String(profile_path) : '',
        followedAt: new Date()
      });
    } else {
      user.followedArtists[existingIdx].name = String(name).trim();
      if (role) user.followedArtists[existingIdx].role = String(role).trim();
      if (profile_path) user.followedArtists[existingIdx].profile_path = String(profile_path);
    }
    await user.save();
    res.json({ success: true, followedArtists: user.followedArtists });
  } catch (error) {
    console.error('Error following artist:', error.message);
    res.status(500).json({ error: 'Failed to follow artist' });
  }
});

// Unfollow an artist by TMDB person id
app.delete('/api/user/follow-artist/:artistId', auth, async (req, res) => {
  const { artistId } = req.params;
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    user.followedArtists = (user.followedArtists || []).filter(
      (a) => String(a.id) !== String(artistId)
    );
    await user.save();
    res.json({ success: true, followedArtists: user.followedArtists });
  } catch (error) {
    console.error('Error unfollowing artist:', error.message);
    res.status(500).json({ error: 'Failed to unfollow artist' });
  }
});

// ─── Friends / Followers / Following & Activity Routes ───────────────────────

// Search users by username to add as friends
app.get('/api/users/search', auth, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = q
      ? { username: { $regex: q, $options: 'i' }, _id: { $ne: req.user.id } }
      : { _id: { $ne: req.user.id } };
    const users = await User.find(filter)
      .select('_id username avatar role followers following createdAt')
      .limit(20)
      .lean();
    res.json({ users });
  } catch (error) {
    console.error('Error searching users:', error.message);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// Get current user's following & followers lists
app.get('/api/users/friends', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('following', '_id username avatar role')
      .populate('followers', '_id username avatar role')
      .lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      following: user.following || [],
      followers: user.followers || [],
    });
  } catch (error) {
    console.error('Error fetching friends:', error.message);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
});

// Follow or unfollow another user
app.post('/api/users/:id/follow', auth, async (req, res) => {
  const targetId = req.params.id;
  if (String(targetId) === String(req.user.id)) {
    return res.status(400).json({ error: 'You cannot follow yourself' });
  }
  try {
    const [me, target] = await Promise.all([
      User.findById(req.user.id),
      User.findById(targetId),
    ]);
    if (!me || !target) {
      return res.status(404).json({ error: 'User not found' });
    }
    const alreadyFollowing = (me.following || []).some((id) => String(id) === String(targetId));
    if (alreadyFollowing) {
      me.following = (me.following || []).filter((id) => String(id) !== String(targetId));
      target.followers = (target.followers || []).filter((id) => String(id) !== String(req.user.id));
    } else {
      me.following = [...(me.following || []), target._id];
      target.followers = [...(target.followers || []), me._id];
    }
    await Promise.all([me.save(), target.save()]);
    res.json({
      following: !alreadyFollowing,
      followingCount: me.following.length,
      followersCount: target.followers.length,
    });
  } catch (error) {
    console.error('Error toggling follow:', error.message);
    res.status(500).json({ error: 'Failed to toggle follow' });
  }
});

// Get friends activity (watched/rated movies + newly created collections)
app.get('/api/friends/activity', auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('following').lean();
    const followingIds = me?.following || [];
    if (followingIds.length === 0) {
      return res.json({ activity: [] });
    }

    const [recentDiary, recentCollections] = await Promise.all([
      Diary.find({ userId: { $in: followingIds } })
        .populate('userId', 'username avatar')
        .sort({ watchedAt: -1 })
        .limit(20)
        .lean(),
      Collection.find({ userId: { $in: followingIds } })
        .populate('userId', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const diaryEvents = recentDiary.map((d) => ({
      id: `diary-${d._id}`,
      type: 'watched',
      username: d.userId?.username || 'Friend',
      avatar: d.userId?.avatar || '',
      movieId: d.movieId,
      title: d.title,
      poster_path: d.poster_path,
      rating: d.userRating,
      review: d.reviewContent,
      timestamp: d.watchedAt || d.createdAt,
    }));

    const collectionEvents = recentCollections.map((c) => ({
      id: `col-${c._id}`,
      type: 'collection',
      username: c.userId?.username || 'Friend',
      avatar: c.userId?.avatar || '',
      collectionId: c._id,
      collectionName: c.name,
      movieCount: (c.movies || []).length,
      timestamp: c.createdAt,
    }));

    const activity = [...diaryEvents, ...collectionEvents].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    res.json({ activity });
  } catch (error) {
    console.error('Error fetching friends activity:', error.message);
    res.status(500).json({ error: 'Failed to fetch friends activity' });
  }
});

const Review = require('./models/Review');

// Get all reviews (for stats, public)
app.get('/api/reviews', async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch all reviews' });
  }
});

// ─── Review Routes ────────────────────────────────────────────────────────────

// Get all reviews for a movie (public)
app.get('/api/reviews/:movieId', async (req, res) => {
  const { movieId } = req.params;
  try {
    const reviews = await Review.find({ movieId: parseInt(movieId) }).sort({ createdAt: -1 }).lean();
    res.json(reviews);
  } catch (error) {
    console.error('Error fetching reviews:', error.message);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add a review (requires auth)
app.post('/api/reviews', auth, async (req, res) => {
  const { movieId, rating, content, gifUrl, parentId } = req.body;
  if (!movieId || !rating || !content) {
    return res.status(400).json({ error: 'movieId, rating, and content are required' });
  }
  try {
    const review = new Review({
      userId: req.user.id,
      movieId: parseInt(movieId),
      rating: parseInt(rating),
      content,
      author: req.user.username,
      gifUrl: gifUrl || '',
      parentId: parentId || null
    });
    await review.save();
    res.status(201).json({ success: true, review });
  } catch (error) {
    console.error('Error saving review:', error.message);
    res.status(500).json({ error: 'Failed to save review' });
  }
});

// Update a review (requires auth)
app.put('/api/reviews/:id', auth, async (req, res) => {
  const { rating, content, gifUrl } = req.body;
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    if (review.userId.toString() !== req.user.id) {
      return res.status(401).json({ error: 'Not authorized to edit this review' });
    }
    
    if (rating !== undefined) review.rating = parseInt(rating);
    if (content !== undefined) review.content = content;
    if (gifUrl !== undefined) review.gifUrl = gifUrl;
    
    await review.save();
    res.json({ success: true, review });
  } catch (error) {
    console.error('Error updating review:', error.message);
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// Delete a review (requires auth)
app.delete('/api/reviews/:id', auth, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    if (review.userId.toString() !== req.user.id) {
      return res.status(401).json({ error: 'Not authorized to delete this review' });
    }
    
    await Review.deleteMany({ parentId: review._id });
    await Review.findByIdAndDelete(req.params.id);
    
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    console.error('Error deleting review:', error.message);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

const Comment = require('./models/Comment');

// ─── Discussion/Comment Routes ───────────────────────────────────────────────

// Fetch discussion comments for a movie (public)
app.get('/api/comments/:movieId', async (req, res) => {
  const { movieId } = req.params;
  try {
    const comments = await Comment.find({ movieId: parseInt(movieId) }).sort({ createdAt: 1 }).lean();
    res.json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error.message);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Post a comment or reply (requires auth)
app.post('/api/comments', auth, async (req, res) => {
  const { movieId, content, parentId } = req.body;
  if (!movieId || !content) {
    return res.status(400).json({ error: 'movieId and content are required' });
  }
  try {
    const comment = new Comment({
      userId: req.user.id,
      movieId: parseInt(movieId),
      content,
      author: req.user.username,
      parentId: parentId || null
    });
    await comment.save();
    res.status(201).json({ success: true, comment });
  } catch (error) {
    console.error('Error posting comment:', error.message);
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

// ─── Scraper Routes (Proxy Server-Side to Bypass CORS) ─────────────────────────

app.get('/api/scraper/availability', async (req, res) => {
  const { title, year, id, country = 'US', mediaType = 'movie' } = req.query;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  // 1. Try TMDB watch providers first (highly accurate, live, global data)
  if (USE_LIVE_API && id && id !== 'undefined') {
    try {
      const typePath = mediaType === 'tv' ? 'tv' : 'movie';
      const tmdbUrl = `${TMDB_BASE_URL}/${typePath}/${id}/watch/providers`;
      const providersRes = await axios.get(tmdbUrl, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' }
      });
      const countryCode = country.toUpperCase();
      const countryData = providersRes.data.results?.[countryCode];
      
      if (countryData) {
        const platforms = [];
        const providerUrls = {
          'Netflix': 'https://netflix.com',
          'Amazon Prime Video': 'https://primevideo.com',
          'Disney Plus': 'https://disneyplus.com',
          'Hotstar': 'https://hotstar.com',
          'Zee5': 'https://zee5.com',
          'Sony Liv': 'https://sonyliv.com',
          'Apple TV': 'https://tv.apple.com',
          'Google Play Movies': 'https://play.google.com'
        };

        const getWatchUrl = (name) => {
          return providerUrls[name] || `https://www.justwatch.com/${country.toLowerCase()}/search?q=${encodeURIComponent(title)}`;
        };

        if (countryData.flatrate) {
          countryData.flatrate.forEach(p => {
            platforms.push({
              name: p.provider_name,
              url: getWatchUrl(p.provider_name),
              icon: p.logo_path ? `https://image.tmdb.org/t/p/original${p.logo_path}` : null,
              color: '#E8FF00',
              type: 'stream'
            });
          });
        }
        if (countryData.rent) {
          countryData.rent.forEach(p => {
            platforms.push({
              name: p.provider_name,
              url: getWatchUrl(p.provider_name),
              icon: p.logo_path ? `https://image.tmdb.org/t/p/original${p.logo_path}` : null,
              color: '#E8FF00',
              type: 'rent'
            });
          });
        }
        if (countryData.buy) {
          countryData.buy.forEach(p => {
            platforms.push({
              name: p.provider_name,
              url: getWatchUrl(p.provider_name),
              icon: p.logo_path ? `https://image.tmdb.org/t/p/original${p.logo_path}` : null,
              color: '#E8FF00',
              type: 'buy'
            });
          });
        }

        if (platforms.length > 0) {
          return res.json({ imdbId: id, platforms, cached: false });
        }
      }
    } catch (err) {
      console.error('TMDB watch providers lookup failed, trying scraper:', err.message);
    }
  }

  // 2. Fallback to JustWatch HTML scraper
  const url = `https://www.justwatch.com/${country.toLowerCase()}/search?q=${encodeURIComponent(title)}`;
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    const html = response.data;
    const $ = cheerio.load(html);

    const platforms = [];
    const seen = new Set();

    const getPlatformDetails = (alt) => {
      let color = '#000';
      let icon = alt[0];
      let valid = false;

      if (alt.includes('Netflix')) { color = '#E50914'; icon = 'N'; valid = true; }
      else if (alt.includes('Amazon') || alt.includes('Prime')) { color = '#00A8E1'; icon = 'P'; valid = true; }
      else if (alt.includes('Disney')) { color = '#113CCF'; icon = 'D'; valid = true; }
      else if (alt.includes('Hulu')) { color = '#1CE783'; icon = 'H'; valid = true; }
      else if (alt.includes('Max') || alt.includes('HBO')) { color = '#9900FF'; icon = 'M'; valid = true; }
      else if (alt.includes('Apple')) { color = '#000000'; icon = 'A'; valid = true; }
      else if (alt.includes('Peacock')) { color = '#000000'; icon = 'Pk'; valid = true; }
      else if (alt.includes('Paramount')) { color = '#0066FF'; icon = 'Pt'; valid = true; }
      else if (alt.includes('Hotstar')) { color = '#020E28'; icon = 'Hs'; valid = true; }
      else if (alt.includes('Jio')) { color = '#D6195E'; icon = 'J'; valid = true; }
      else if (alt.includes('Zee5')) { color = '#FF0000'; icon = 'Z'; valid = true; }
      else if (alt.includes('Sony')) { color = '#2E0062'; icon = 'S'; valid = true; }
      else if (alt.includes('Google Play')) { color = '#000000'; icon = 'G'; valid = true; }
      else if (alt.includes('YouTube')) { color = '#FF0000'; icon = 'Y'; valid = true; }
      else if (alt.includes('iTunes')) { color = '#000000'; icon = 'i'; valid = true; }

      return { valid, color, icon };
    };

    const firstResult = $('.title-list-row__column').first();
    if (firstResult.length > 0) {
      firstResult.find('img[alt]').each((i, el) => {
        const alt = $(el).attr('alt') || '';
        const src = $(el).attr('data-src') || $(el).attr('src') || '';

        if (alt && !seen.has(alt)) {
          const { valid, color, icon: fallbackIcon } = getPlatformDetails(alt);
          if (valid) {
            let type = 'stream';
            if (alt.includes('Google Play') || alt.includes('iTunes') || alt.includes('YouTube')) {
              type = 'rent';
            }
            platforms.push({
              name: alt.replace(' - ', ''),
              url: `https://www.justwatch.com/${country.toLowerCase()}/search?q=${encodeURIComponent(title)}`,
              icon: src || fallbackIcon,
              color,
              type
            });
            seen.add(alt);
          }
        }
      });
    }

    res.json({ imdbId: id, platforms, cached: false });
  } catch (error) {
    console.error('Error fetching availability:', error.message);
    res.json({ imdbId: id, platforms: [], cached: false });
  }
});

app.get('/api/scraper/feed', async (req, res) => {
  const { title } = req.query;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const results = [];
  const promises = [];

  // 1. Fetch Reddit
  promises.push((async () => {
    try {
      const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(title)}&sort=relevance&t=month&limit=12`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      const children = response.data?.data?.children || [];
      const items = children.map(child => ({
        source: 'reddit',
        id: `reddit-${child.data.id}`,
        title: child.data.title,
        url: `https://www.reddit.com${child.data.permalink}`,
        author: `u/${child.data.author}`,
        score: child.data.score,
        comments: child.data.num_comments,
        image: child.data.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, '&'),
        timestamp: new Date(child.data.created_utc * 1000).toISOString()
      }));
      results.push(...items);
    } catch (e) {
      console.error('Reddit fetch failed:', e.message);
    }
  })());

  // 2. Fetch News RSS
  promises.push((async () => {
    try {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(title)}&hl=en-US&gl=US&ceid=US:en`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const $ = cheerio.load(response.data, { xmlMode: true });
      const items = [];
      $('item').each((i, el) => {
        items.push({
          source: 'google',
          id: `news-${Math.random().toString(36).substr(2, 9)}`,
          title: $(el).find('title').text(),
          url: $(el).find('link').text(),
          timestamp: new Date($(el).find('pubDate').text()).toISOString(),
          author: $(el).find('source').text() || 'Google News'
        });
      });
      results.push(...items.slice(0, 8));
    } catch (e) {
      console.error('News fetch failed:', e.message);
    }
  })());

  // 3. Fetch YouTube
  promises.push((async () => {
    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' ending explained review breakdown theory trailer')}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      const data = response.data;
      const videoIds = new Set();
      const regex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      let match;
      while ((match = regex.exec(data)) !== null) {
        videoIds.add(match[1]);
        if (videoIds.size >= 8) break;
      }
      
      const items = Array.from(videoIds).map((id, index) => {
        let videoTitle = `${title} - Theory & Breakdown`;
        if (index === 0) videoTitle = `${title} - Official Trailer`;
        else if (index === 1) videoTitle = `${title} Ending Explained & Details`;
        else if (index === 2) videoTitle = `${title} Movie Review & Analysis`;

        return {
          source: 'youtube',
          id: `yt-${id}`,
          videoId: id,
          title: videoTitle,
          url: `https://www.youtube.com/watch?v=${id}`,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          timestamp: new Date().toISOString()
        };
      });
      results.push(...items);
    } catch (e) {
      console.error('YouTube fetch failed:', e.message);
    }
  })());

  // 4. Fetch DeviantArt
  promises.push((async () => {
    try {
      const url = `https://www.deviantart.com/search?q=${encodeURIComponent(title + ' fan art')}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      const $ = cheerio.load(response.data);
      const items = [];
      $('img').each((i, el) => {
        const src = $(el).attr('src');
        if (src && src.includes('wixmp.com') && !src.includes('avatar') && !src.includes('emoji')) {
          items.push({
            source: 'deviantart',
            id: `art-${Math.random().toString(36).substr(2, 9)}`,
            url: src,
            title: $(el).attr('alt') || `${title} Fan Art`,
            author: 'DeviantArt',
            timestamp: new Date().toISOString()
          });
        }
      });
      results.push(...items.slice(0, 8));
    } catch (e) {
      console.error('DeviantArt fetch failed:', e.message);
    }
  })());

  await Promise.all(promises);

  const mixedResults = results.sort(() => Math.random() - 0.5);
  res.json(mixedResults);
});

// ─── Database & Server ────────────────────────────────────────────────────────

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✓ MongoDB connected');
    console.log(`✓ Mode: ${USE_LIVE_API ? '🌐 LIVE (TMDB API)' : '🎭 MOCK DATA'}`);
    
    try {
      const https = require('https');
      const fs = require('fs');
      const path = require('path');
      
      const keyPath = path.join(__dirname, '../frontend/certificates/localhost-key.pem');
      const certPath = path.join(__dirname, '../frontend/certificates/localhost.pem');
      
      if (false) { // fs.existsSync(keyPath) && fs.existsSync(certPath)
        const options = {
          key: fs.readFileSync(keyPath),
          cert: fs.readFileSync(certPath)
        };
        https.createServer(options, app).listen(PORT, () => {
          console.log(`✓ Server running on https://localhost:${PORT}`);
        });
      } else {
        app.listen(PORT, () => console.log(`✓ Server running on http://localhost:${PORT}`));
      }
    } catch (error) {
      console.error('Failed to start HTTPS server, falling back to HTTP:', error);
      app.listen(PORT, () => console.log(`✓ Server running on http://localhost:${PORT}`));
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));
