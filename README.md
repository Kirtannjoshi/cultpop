<div align="center">

<img src="Asset/cultpop-logo-dark.svg" alt="CultPop" width="220" />

### The premium media universe for cinema, music, literature & culture.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Express](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://mongodb.com)

</div>

---

## ✨ What is CultPop?

**CultPop** is a full-stack media logging and discovery platform. It unifies movies, music soundtracks, books, and social discussion into a single, premium dark-mode interface. 

Log what you've watched or read, check music soundtrack listings, view author biographies, and browse a personalized social feed.

---

## 🎯 Core Features

- **🎬 Cinema & TV**: Browse trending or new releases. Detailed pages feature runtime, ratings, trailers, cast lists, and watch provider availability.
- **🎵 Soundtracks**: iTunes integration pulls full movie soundtrack albums, featuring an inline 30-second audio preview player.
- **📚 Books & Literature**: Search books via Google Books API. Book detail views contain synopsis, page count, and buy links.
- **✍️ Wikipedia Biographies**: Dynamic author profile pages load biographical summaries and portraits live from the Wikipedia REST API.
- **📰 Doomscroll Feed**: A Threads-style social feed with inline image cards, publisher domains, and community tags (Reddit, News, YouTube).
- **🔒 Collections & Auth**: Email/password & Google login. Create custom lists, TBR (To-Be-Read) shelves, and watchlists.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Turbopack
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **APIs**: TMDB (movies), iTunes (music), Google Books (literature), Wikipedia (biographies)

---

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/Kirtannjoshi/cultpop.git
cd cultpop
```

### 2. Backend Setup
In `/backend`, install dependencies and create a `.env` file:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/cultpop
JWT_SECRET=your_jwt_secret_key
TMDB_TOKEN=your_tmdb_jwt_token
OMDB_API_KEY=your_omdb_key
```
Start server:
```bash
npm start
```

### 3. Frontend Setup
In `/frontend`, install dependencies and create a `.env.local` file:
```env
BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_API_URL=/backend
GOOGLE_CLIENT_ID=your_google_id
GOOGLE_CLIENT_SECRET=your_google_secret
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```
Start development client:
```bash
npm run dev
```
🎉 Open `http://localhost:3000` to run CultPop locally!

