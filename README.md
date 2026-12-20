# PerkPost

A modern, responsive mini social post web application built with **React + Vite**, **Node.js + Express**, and **MongoDB + Mongoose** (strictly **two collections**: `users` and `posts`).

Inspired by the simplicity of TaskPlanet's social feed, PerkPost delivers an original, minimal UI with full **light/dark mode** support, real-time engagement, rewards, and persistent media uploads via **Cloudinary**.

---

## Features

- **Landing Page (`/`)**: Subtle animated hero, feature overview, how-it-works steps, floating ambient background, and instant **Get Started** access to the public feed. Logged-in users go straight to `/feed`.
- **Authentication**: Signup & login with email/password (`bcryptjs` hashing, `JWT` auth), protected routes, and persistent session rehydration via `/api/auth/me`.
- **Public Social Feed (`/feed`)**:
  - Text-only, image-only, or text + image posts (Multer + Cloudinary)
  - Custom **Emoji Picker** (search, categories, recent emojis)
  - **Interactive Polls** (2–6 options, `24h` / `3 Days` / `7 Days`, atomic 1-vote-per-user with percentage bars)
  - **Promotional Posts** (dedicated `All Posts` | `Promotions` filter & composer tab)
  - Search posts, polls, promotions, and `@usernames` (debounced live search)
  - Filter tabs: **All Posts**, **For You**, **Most Liked**, **Most Commented**, **Most Shared**
  - Cursor-based pagination for `All Posts` and page-based pagination for sorted views
- **Engagement & Moderation**:
  - Optimistic **Like / Unlike** (1 like per user, atomic, saved usernames list modal)
  - Expandable **Comments** with commenter usernames and delete permissions
  - **Share** counter (native share sheet / copy link)
  - **Follow / Following** users with live follower & following counts
  - **Edit Own Post** (regular posts, poll questions, promotions) with `Edited` label
  - **Delete Own Post** (cleans up Cloudinary asset) and **Report Post** (7 predefined reasons)
- **Profile, Points, Wallet & Leaderboard**:
  - **Full Profile (`/profile`)**: Cover banner, share profile, profile photo upload (initials fallback), `Following` / `Followers` / `Posts`, milestone progress bar, and **My Posts / Liked / Commented** tabs
  - **Daily Rewards**: Sticky right sidebar on desktop, collapsible card on mobile (`+100` first daily post, `0/15` like/comment progress, `+25` one-time profile photo bonus, daily streak)
  - **Points Overview & History (`/points`)** + **More Ways to Earn (`/earn`)**
  - **Wallet (`/wallet`)** & **Slab-Based Converter (`/convert`)** (`500` → `5,00,000` pts with `60%–100%` INR wallet slabs; demo wallet, no real payouts)
  - **Live Leaderboard (`/leaderboard`)**: Top 3 podium and ranked list by `totalPointsEarned`
- **UI & Design**: Custom CSS Modules + CSS design tokens, `lucide-react` icons, **light/dark mode** toggle, responsive desktop/tablet/mobile layouts (**no Tailwind CSS or Material UI**).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router 7, Axios, CSS Modules, CSS Design Tokens, `lucide-react` |
| **Backend** | Node.js, Express.js, Mongoose, JWT, `bcryptjs`, Multer 2, Cloudinary, CORS, Helmet, Morgan |
| **Database** | MongoDB |

---

## Project Structure

```text
Social-Post/
├── backend/
│   ├── src/
│   │   ├── config/        # MongoDB & Cloudinary setup
│   │   ├── controllers/   # authController.js, postController.js
│   │   ├── middleware/    # JWT auth, Multer upload, error handler
│   │   ├── models/        # User.js ("users"), Post.js ("posts")
│   │   ├── routes/        # authRoutes.js, postRoutes.js
│   │   ├── utils/         # ApiError, validators, avatarColors
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/            # _redirects (Netlify SPA rewrite)
│   ├── src/
│   │   ├── api/           # Axios client & API helpers
│   │   ├── components/    # layout/, post/, auth/, ui/
│   │   ├── context/       # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/         # Landing, Feed, Profile, Points, Wallet, Convert, Earn, Leaderboard, Auth
│   │   ├── styles/        # tokens.css (light + dark), global.css
│   │   └── utils/         # formatDate.js
│   ├── .env.example
│   ├── vercel.json        # Vercel SPA rewrite
│   └── package.json
├── .gitignore
└── README.md
```

## Key REST API Endpoints

### Auth, Profile, Rewards & Leaderboard (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/signup` | Public | Create user (`+50` welcome pts), return JWT |
| `POST` | `/login` | Public | Authenticate user, return JWT |
| `GET` | `/me` | Required | Current user profile |
| `GET` | `/profile` | Required | Full profile stats + `myPosts`, `likedPosts`, `commentedPosts` |
| `PATCH` / `DELETE` | `/avatar` | Required | Upload/remove profile photo via Cloudinary |
| `GET` | `/points` | Required | Points overview & filtered `pointHistory` |
| `GET` | `/daily-rewards` | Required | Daily tasks progress, streak & points left |
| `POST` | `/convert-points` | Required | Convert points via slab (`slabPoints`) or multiple of 100 |
| `POST` | `/convert-inr` | Required | Convert wallet INR back into points |
| `POST` / `DELETE` | `/users/:userId/follow` | Required | Follow / unfollow user |
| `GET` | `/leaderboard` | Optional | Top 50 users ranked by `totalPointsEarned` |

### Posts, Polls, Likes, Comments, Share & Report (`/api/posts`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Optional | Feed (`?sort=latest\|for_you\|most_liked\|most_commented\|most_shared&search=&postType=&cursor=&page=&limit=&author=me`) |
| `GET` | `/:id` | Optional | Single post |
| `POST` | `/` | Required | Create post, poll, or promotion (`multipart/form-data`) |
| `PATCH` | `/:id` | Owner | Edit own post, poll question, or promotion |
| `DELETE` | `/:id` | Owner | Delete own post & Cloudinary image |
| `POST` / `DELETE` | `/:id/like` | Required | Atomic like (once per user) / unlike |
| `POST` | `/:id/comments` | Required | Add embedded comment |
| `DELETE` | `/:id/comments/:commentId` | Owner / Post Owner | Delete comment |
| `POST` | `/:id/vote` | Required | Cast single vote on a poll |
| `POST` | `/:id/share` | Public | Increment share counter |
| `POST` | `/:id/report` | Required | Report post (once per user) |

Health check: `GET /api/health`

---

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # Fill in MONGO_URI, JWT_SECRET, and Cloudinary keys
npm run dev            # Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev            # Runs on http://localhost:5173 (proxies /api -> localhost:5000)
```

---

## Deployment Guide

### Backend → Render
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `MONGO_URI` *(MongoDB Atlas connection string)*
  - `JWT_SECRET` *(strong random string)*
  - `JWT_EXPIRES_IN=7d`
  - `CLIENT_URL` *(your live Vercel/Netlify URL, no trailing slash)*
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER=perkpost`

### Frontend → Vercel or Netlify
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
- SPA routing rewrites are preconfigured via `frontend/vercel.json` (Vercel) and `frontend/public/_redirects` (Netlify).

---

## Live Links
- **Frontend:** _Add deployed URL here_
- **Backend:** _Add deployed URL here_
