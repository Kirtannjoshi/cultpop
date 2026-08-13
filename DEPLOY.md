# Deployment Guide — CultPop (v1.0.0-alpha)

This guide provides steps and recommendations for deploying both the Frontend and Backend of CultPop to production.

---

## 1. Database Setup (MongoDB Atlas)

Before hosting the backend, move from your local MongoDB (`mongodb://127.0.0.1`) to a cloud-based instance:
1. Sign up for a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free shared cluster (e.g. M0 tier).
3. In **Network Access**, allow access from anywhere (`0.0.0.0/0`) so that your host server can connect.
4. In **Database Access**, create a user and copy the connection string.
5. Save the connection string in your `.env` file as `MONGO_URI` (replace `<password>` with your user password).

---

## 2. Backend Deployment (Render or Railway)

Since your backend is an Express server, **Render** or **Railway** are the best options:

### Option A: Render (Free Tier)
1. Sign up at [Render](https://render.com) and connect your GitHub repository.
2. Select **New Web Service**.
3. Choose the branch and folder (root folder `backend`).
4. Set the build and start commands:
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
5. Under **Environment Variables**, add the following keys:
   - `MONGO_URI` (Your MongoDB Atlas connection string)
   - `JWT_SECRET` (A strong random string, e.g. `cultpop_jwt_production_key_xyz`)
   - `TMDB_TOKEN` (Your TMDB API Read Access Token)
   - `PORT` (Render sets this automatically, but you can set it to `5000` or let it auto-assign)
6. Deploy! Render will provide a public URL (e.g. `https://cultpop-backend.onrender.com`).

---

## 3. Frontend Deployment (Vercel)

For Next.js, **Vercel** is the official and most optimized hosting platform:

1. Sign up at [Vercel](https://vercel.com) using your GitHub account.
2. Click **Add New** > **Project** and select your GitHub repository.
3. In the project settings, set the **Root Directory** to `frontend`.
4. Leave the **Build and Output Settings** as default (Vercel detects Next.js automatically).
5. In **Environment Variables**, configure your backend endpoints:
     - Set `BACKEND_URL` to your production backend URL (e.g. `https://cultpop-backend.onrender.com`). This absolute path is required for Next.js Serverless Functions (SSR) to communicate with your backend database.
     - Set `NEXT_PUBLIC_API_URL` to `/backend`. This matches Vercel's rewrite proxy for client-side API requests.
6. Deploy! Vercel will build your static files and serverless routes, providing a live URL.

---

## 4. GitHub Setup

Make sure you do **NOT** commit credentials (like your `.env` variables or `node_modules`) to GitHub:
1. Verify that your `.gitignore` in both the root/frontend/backend folders contains:
   ```env
   .env
   .env.local
   node_modules/
   .next/
   ```
2. Push your code to a private or public GitHub repository:
   ```bash
   git add .
   git commit -m "feat: implement user auth & clean up files"
   git push origin main
   ```
