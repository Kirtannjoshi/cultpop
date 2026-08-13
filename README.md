<div align="center">

<img src="Asset/cultpop-logo-light.svg" alt="CultPop" width="220" />

### The premium media universe for cinema, music, literature & culture.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://mongodb.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-E8FF00?labelColor=111111)](LICENSE)

</div>

---

## ✨ What is CultPop?

**CultPop** is a full-stack social media hub for pop culture enthusiasts. It unifies cinema, music soundtracks, literature, and video games into a single premium platform — inspired by Letterboxd, but built for every media type.

Log what you've watched. Discover what's trending. Follow the artists, actors, and directors that move you. Listen to soundtracks. Read the culture.

---

## 🎯 Features

### 🎬 Cinema & TV
- Browse **trending movies and TV shows** powered by TMDB
- Full **media detail pages** — ratings, cast, crew, genres, seasons, trailers
- **Watch providers** (Netflix, Prime, Disney+, etc.) with regional availability
- Log films to your personal **Diary** — mark as Watched, add to Watchlist, or Like
- **Personalized recommendations** based on your genre affinity

### 🎵 Music & Soundtracks
- **Movie Soundtracks** fetched live from iTunes — with 30-second preview player and scrubber
- Redirect to **Apple Music**, **Spotify**, and **YouTube Music**
- **Artist / Album detail pages** with full tracklist and like/watchlist actions
- Top charts, new releases, and curated music discovery via iTunes RSS

### 👤 People & Artists
- Unified **Person profile pages** for actors, directors, and music artists
- Follow system syncing TMDB contributors and iTunes musicians
- Filter your follows by `All`, `Cinema`, or `Music`

### 📚 Literature & Books
- Search books powered by the **Google Books API**
- Rich **book detail pages** showing title, author, description, page count, categories, preview links, and Google Play Store buy buttons
- Dynamic **Author pages** detailing their catalog and fetching biographies/portrait photos live from the **Wikipedia REST API**
- Book read lists (watched list) and TBR (To Be Read) lists

### 🔍 Discover & Search
- **Global multi-category search**: Movies, TV, Music Albums, Books (Google Books)
- Filter chips for genres, categories, and release years
- Infinite scroll with `IntersectionObserver` (no scroll lag)

### 📰 Your Feed
- Twitter/Threads-style **social feed** with posts from Reddit, YouTube, Letterboxd, and Google News
- Personalized based on your watched list and followed creators
- Like ❤️, comment 💬, share 🔗, and bookmark 🔖 posts

### 📚 Library
- Personal collections: **Watchlist**, **Liked**, **Watched**, **Music Library**
- Create and manage **custom collections**
- Album likes and music watchlist stored locally

### 🔐 Authentication
- Email/password registration and login
- **Google OAuth** via NextAuth.js
- JWT tokens for protected API routes

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), TypeScript, Tailwind CSS, Turbopack |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose |
| **Auth** | NextAuth.js (Google OAuth), JWT |
| **APIs** | TMDB, iTunes Search, Google Books, Wikipedia, OMDb |
| **UI** | Lucide React, React Hot Toast, Custom CSS animations |
| **Deployment** | Vercel (frontend), Railway / Render (backend) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js `v18+`
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))
- TMDB API key → [themoviedb.org](https://www.themoviedb.org/settings/api)
- OMDb API key → [omdbapi.com](https://omdbapi.com)
- Google OAuth credentials (optional) → [console.cloud.google.com](https://console.cloud.google.com)

---

### 1. Clone the repository

```bash
git clone https://github.com/Kirtannjoshi/cultpop.git
cd cultpop
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `/backend`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/cultpop
JWT_SECRET=your_super_secret_key

TMDB_API_KEY=your_tmdb_api_key
OMDB_API_KEY=your_omdb_api_key
```

Start the backend:

```bash
npm start
```

The API will be running at `http://localhost:5000`.

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

Create a `.env.local` file in `/frontend`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000

TMDB_API_KEY=your_tmdb_api_key
OMDB_API_KEY=your_omdb_api_key

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```

Start the dev server:

```bash
npm run dev
```

App is now live at `http://localhost:3000` 🎉

---

## 📁 Project Structure

```
cultpop/
├── frontend/                  # Next.js 15 App Router
│   └── src/
│       ├── app/
│       │   ├── page.tsx       # Home — Discover + Feed tabs
│       │   ├── movie/[id]/    # Movie detail page
│       │   ├── tv/[id]/       # TV show detail page
│       │   ├── music/album/   # Album detail page
│       │   ├── person/[id]/   # Actor / artist profile
│       │   ├── book/[id]/     # Book detail page [NEW]
│       │   ├── author/[name]/ # Author profile & catalog page [NEW]
│       │   ├── search/        # Multi-category search
│       │   ├── library/       # Personal library
│       │   ├── profile/       # User profile
│       │   └── api/           # Next.js API routes (TMDB, Books, Spotify, etc.)
│       └── components/
│           ├── Navbar.tsx         # Top + bottom mobile nav
│           ├── MediaDetailView.tsx # Movie/TV detail UI
│           ├── AlbumDetailView.tsx # Music album detail UI
│           ├── BookDetailView.tsx # Book detail UI [NEW]
│           ├── AuthorClientLayout.tsx # Author book layout [NEW]
│           ├── SpotifyArtistCard.tsx # Artist profile
│           ├── MovieSoundtrack.tsx   # Soundtrack player
│           ├── GlobalFeed.tsx        # Personalized feed
│           ├── FeedCard.tsx          # Threads-style post card
│           ├── DiscoverHub.tsx       # Category tabs + content
│           └── MusicHub.tsx          # Music discovery
│
├── backend/                   # Express REST API
│   ├── server.js              # All routes and controllers
│   └── models/
│       ├── User.js
│       ├── Watchlist.js
│       ├── Review.js
│       └── Collection.js
│
└── Asset/                     # Brand assets (logos, icons)
```

---

## 🔌 API Overview

The backend exposes the following key REST endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register new user |
| `POST` | `/api/auth/login` | Login, returns JWT |
| `GET` | `/api/watchlist` | Get user's watchlist |
| `POST` | `/api/watchlist` | Add to watchlist / likes |
| `DELETE`| `/api/watchlist/:id` | Remove from watchlist |
| `GET` | `/api/diary` | Get watched diary |
| `POST` | `/api/diary` | Log a watched movie |
| `DELETE`| `/api/diary/:id` | Remove diary entry |
| `GET` | `/api/reviews` | Get all reviews |
| `POST` | `/api/reviews` | Create a review |
| `GET` | `/api/collections` | Get user collections |
| `POST` | `/api/collections` | Create a collection |
| `GET` | `/api/follows` | Get followed people/artists |

---

## 🏗️ Architecture

```
┌─────────────┐     ┌─────────────────────┐     ┌──────────────────┐
│   Browser   │────▶│  Next.js Frontend   │────▶│  Express Backend │
│             │     │  (App Router / TSX) │     │  (Node + Mongo)  │
└─────────────┘     └──────────┬──────────┘     └──────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │   External APIs     │
                    │  • TMDB (movies/TV) │
                    │  • iTunes (music)   │
                    │  • OMDb (ratings)   │
                    │  • Google Books     │
                    │  • Wikipedia (bios) │
                    └─────────────────────┘
```

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with ❤️ by **Kirtan Joshi**

⭐ Star this repo if you love CultPop!

</div>
