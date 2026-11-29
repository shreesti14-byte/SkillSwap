# SkillSwap — Community Skill Exchange & Professional Mentorship Platform

**Tagline:** *Learn together. Grow together.*

SkillSwap is a full-stack community skill-sharing and professional mentorship platform built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. It connects learners seeking guidance with practitioners willing to mentor—without forcing reciprocal skill trades.

Users can join as a **Mentor**, **Learner**, or **Mentor + Learner**.

---

## Key Features

- **Flexible Participation Modes:** Mentor, Learner, or Both—no forced 1:1 skill barter.
- **Secure Cookie-Based Authentication:** JWT stored in `HttpOnly` cookies, `bcrypt` password hashing, Zod input validation, and role-based access control.
- **Smart Rule-Based Mentor Matching:** Transparent matching scores combining requested skills, mentor proficiency vs. learner level, overlapping weekly availability, shared interests, and ratings.
- **Mentor & Skill Discovery:** Search with suggestions, filter by category, proficiency, availability day/time slot, and minimum rating; sort by relevance, rating, experience, or newest; grid/list views; and pagination.
- **Full Mentorship Lifecycle:**
  1. Learner sends mentorship request with skill, learning objective, and personal message.
  2. Mentor accepts or rejects (validating state transitions on the backend).
  3. Accepted requests automatically create an active mentorship workspace.
  4. Participants schedule, reschedule, complete, or cancel 1:1 sessions.
  5. Learners track learning goals and milestones with automatic progress percentages.
  6. Participants share learning resources (links and document uploads via Multer).
  7. Completed mentorships unlock 1–5 star mentor reviews (duplicate reviews prevented by unique schema constraint).
- **Notifications & Bookmarks:** Real-time-style notification tracking with read/unread state and mentor bookmarking.
- **Protected Admin Console (`/admin`):** Platform analytics (Recharts), user suspension/activation, skill category management, moderation of reported accounts, and inappropriate content removal.
- **Responsive SaaS UI & Dark Mode:** Mobile drawer navigation, loading skeletons, empty/error states, toast alerts, and confirmation dialogs.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router DOM v6, TanStack React Query v5, React Hook Form + Zod, Axios, Lucide React, Recharts.
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`, `multer`, `zod`.

---

## Project Structure

```text
SkillExchangePlatform/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── controllers/     # Route business logic
│   │   ├── middleware/      # Auth, Admin, Error, Multer, Zod validation
│   │   ├── models/          # 12 Mongoose schemas
│   │   ├── routes/          # Modular REST API routers
│   │   ├── seed/            # Database seed script (16 users, 9 categories, 40+ skills)
│   │   ├── services/        # Rule-based matching & notification helpers
│   │   ├── utils/           # ApiError, asyncHandler, JWT cookie helpers, slugify
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js           # Express application setup
│   │   └── server.js        # Server bootstrap
│   ├── uploads/             # Uploaded resource documents
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, and mentor card components
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext
│   │   ├── hooks/           # Custom hooks (useDebounce)
│   │   ├── layouts/         # PublicLayout & DashboardLayout
│   │   ├── pages/           # Auth, Explore, Dashboard, Mentorship, Admin pages
│   │   ├── routes/          # AppRoutes & Protected/Admin route guards
│   │   ├── services/        # Axios client & API service functions
│   │   └── utils/           # Constants & date formatters
│   └── .env.example
└── README.md
```

---

## Installation & Local Setup

### Prerequisites
- Node.js v18+ (tested on v24.13.0)
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Configure Environment Variables

Create `backend/.env` from `backend/.env.example`:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/skillswap
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_SECURE=false
```

Create `frontend/.env` from `frontend/.env.example` (optional in dev since Vite proxies `/api` to `http://localhost:5000`):
```env
VITE_API_URL=/api
```

### 2. Install Dependencies

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. Seed Demo Data

```bash
npm run seed --prefix backend
```

This seeds:
- **16 demo users** (admin, mentors, learners, and mentor+learner profiles)
- **9 skill categories** (Programming, Web Development, Data Science, AI/ML, Cloud Computing, UI/UX Design, Communication, Career Development, Business and Marketing)
- **41 user skills**
- Sample mentorship requests, active & completed mentorships, sessions, learning goals, resources, reviews, notifications, and moderation reports.

### 4. Run the Application

Open two terminals:

**Terminal 1 (Backend API on port 5000):**
```bash
npm run dev --prefix backend
```

**Terminal 2 (Frontend Vite dev server on port 5173):**
```bash
npm run dev --prefix frontend
```

Open `http://localhost:5173` in your browser.

---

## Demo Accounts

All seeded demo accounts use the default seed password defined by `DEMO_ACCOUNT_PASSWORD` (default in local seed: `SkillSwapDemo123!`).

| Role | Email | Mode |
| --- | --- | --- |
| **Learner** | `learner@skillswap.demo` | Learner |
| **Mentor** | `mentor@skillswap.demo` | Mentor |
| **Both (Mentor + Learner)** | `sofia.alvarez@skillswap.demo` | Both |
| **Admin** | `admin@skillswap.demo` | Admin / Mentor |

---

## Database Models Overview

1. **User:** Profile details, hashed password, `role` (`user`/`admin`), `mode` (`mentor`/`learner`/`both`), `status` (`active`/`suspended`), `experienceLevel`, `interests`, `availability`, rating aggregates, and virtual `profileCompletion`.
2. **SkillCategory:** Curated categories with unique `slug`, description, icon, and `isActive` flag.
3. **Skill:** User-owned skills (`teach` or `learn`) linked to `User` and `SkillCategory` with proficiency level and years of experience.
4. **MentorshipRequest:** Tracks `sender`, `receiver`, `skill`, `learningObjective`, `message`, `preferredSchedule`, and `status` (`Pending`, `Accepted`, `Rejected`, `Cancelled`).
5. **Mentorship:** Created automatically when a request is accepted; tracks `mentor`, `learner`, `skillName`, `status` (`Active`, `Completed`, `Cancelled`).
6. **Session:** Scheduled 1:1 sessions linked to a mentorship (`Scheduled`, `Completed`, `Cancelled`, `Rescheduled`).
7. **Review:** 1–5 star ratings and feedback linked uniquely to a completed `Mentorship` (`unique: true` prevents duplicate reviews).
8. **Notification:** Per-user activity alerts for requests, sessions, completions, and reviews with `isRead` tracking.
9. **SavedMentor:** Bookmarked mentors per user with unique `(user, mentor)` index.
10. **LearningGoal:** Goals with embedded `milestones` subdocuments and automatic `progress` percentage calculation.
11. **Resource:** Shared learning links, uploaded documents, approval status, and optional premium credit cost gating.
12. **Report:** Account moderation reports (`open`, `reviewed`, `resolved`, `dismissed`) with admin review metadata.
13. **Wallet:** Tracks `balance`, `totalEarned` (lifetime credits), `totalSpent`, `mentorshipEarned`, and `learningSpent`.
14. **Transaction:** Immutable credit/debit ledger with unique `idempotencyKey`, `type`, `status`, `isSuspicious` flag, and audit metadata.
15. **RewardRule:** Configurable platform earning and spending credit values.
16. **LevelConfig:** Configurable progression tiers (`Beginner`, `Skill Explorer`, `Knowledge Sharer`, `Skill Master`) based on lifetime credits earned.
17. **Achievement & UserAchievement:** Mentorship, learning, and community badges with live criteria evaluation and unlock dates.
18. **Workshop:** Credit-bookable live community workshops.

---

## SkillSwap Credits, Levels & Rewards Rules

> **Note:** SkillSwap Credits are virtual community points used exclusively inside the platform and do not represent real money or cash.

### Default Earning Rules
| Activity | Credits |
| --- | --- |
| Complete 30-minute mentorship session (mentor) | +20 |
| Complete 60-minute mentorship session (mentor) | +40 |
| Share an approved useful learning resource | +5 |
| Submit feedback after a completed session | +5 |
| Complete 100% of your profile (one-time) | +10 |
| Refer a new verified user | +20 |

### Default Spending & Refund Policy
- **Book 30-minute session:** 20 credits • **Book 60-minute session:** 40 credits
- **Join community workshop:** 50 credits • **Unlock premium resource:** Configurable per resource (default 15 credits)
- **Booking & Escrow:** Credits are checked and deducted atomically when the learner confirms a booking, and released to the mentor only upon verified session completion.
- **Cancellation Refunds:** 100% refund if cancelled by the mentor or by the learner with **24+ hours** notice; 50% refund if cancelled by the learner with **less than 24 hours** notice.

### Progression Levels (Based on Lifetime Credits Earned)
- **Beginner:** 0–99 • **Skill Explorer:** 100–299 • **Knowledge Sharer:** 300–599 • **Skill Master:** 600+ *(spending credits never lowers your level)*.

---

## REST API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/signup` — Register account + onboarding skills + optional `referralCode` and set HttpOnly JWT cookie
- `POST /api/auth/login` — Authenticate and set HttpOnly JWT cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Fetch authenticated user profile, skills, wallet, and level progress

### Users (`/api/users`)
- `GET /api/users` — Discover mentors/learners with search, category, proficiency, availability, rating, sort, and pagination
- `GET /api/users/recommended` — Smart rule-based mentor recommendations for authenticated user
- `GET /api/users/stats/platform` — Public platform statistics
- `GET /api/users/:id` — Public profile with skills, level, unlocked badges, reviews, and mentorship stats
- `PUT /api/users/profile` — Update authenticated user's profile & availability (auto-awards profile completion bonus once)
- `DELETE /api/users/:id` — Delete user (owner or admin)

### Skills & Categories (`/api/skills`, `/api/categories`)
- `GET /api/skills` — List skills or grouped skill catalog (`?grouped=true`)
- `GET /api/skills/:idOrSlug` — Skill detail with mentors, learners, and related resources
- `POST /api/skills` — Add a teach/learn skill
- `PUT /api/skills/:id` — Update owned skill
- `DELETE /api/skills/:id` — Delete owned skill
- `GET /api/categories` — List skill categories
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` — Admin category management

### Requests, Mentorships & Sessions
- `POST /api/requests` — Send mentorship request
- `GET /api/requests/sent` & `GET /api/requests/received` — List requests
- `PATCH /api/requests/:id/accept` — Accept request & create active mentorship
- `PATCH /api/requests/:id/reject` — Reject request (mentor)
- `PATCH /api/requests/:id/cancel` — Cancel request (sender)
- `GET /api/mentorships`, `GET /api/mentorships/:id`, `PATCH /api/mentorships/:id/complete`, `PATCH /api/mentorships/:id/cancel`
- `POST /api/sessions`, `GET /api/sessions`, `PATCH /api/sessions/:id/confirm-booking`, `POST /api/sessions/:id/feedback`, `PUT /api/sessions/:id`, `DELETE /api/sessions/:id`

### Wallet, Rewards & Leaderboard
- `GET /api/wallet`, `GET /api/wallet/transactions` — Wallet balances, level progression, and filtered/paginated transaction history
- `GET /api/rewards`, `GET /api/rewards/achievements`, `GET /api/rewards/my-achievements` — Rules, level tiers, and achievement badge progress
- `POST /api/rewards/workshops/:id/book`, `POST /api/rewards/resources/:id/unlock` — Spend credits on workshops and premium resources
- `GET /api/leaderboard?type=overall|mentors|learners|contributors&period=weekly|monthly|all` — Community rankings

### Goals, Resources, Saved Mentors, Reviews, Notifications & Admin
- `GET/POST/PUT/DELETE /api/goals`, `PATCH /api/goals/:id/milestones/:milestoneId`
- `GET/POST/DELETE /api/resources` (supports multipart `file` upload + `+5` credit reward)
- `GET /api/saved-mentors`, `POST/DELETE /api/saved-mentors/:mentorId`
- `POST /api/reviews`, `GET /api/reviews/my`, `GET /api/reviews/:userId`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `POST /api/reports`
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/reports`, `PATCH /api/admin/reports/:id`, `DELETE /api/admin/content/:type/:id`
- `GET /api/admin/credits/overview`, `GET /api/admin/credits/transactions`, `POST /api/admin/credits/adjust`, `PUT /api/admin/reward-rules`, `PUT /api/admin/levels`, `PUT /api/admin/achievements`, `POST /api/admin/workshops`

---

## Project Screenshots

> Add screenshots after running the app locally (`docs/screenshots/`):
> - Landing Page (`/`)
> - Mentor Discovery (`/mentors`)
> - Personalized Dashboard (`/dashboard`)
> - Wallet & Transactions (`/wallet`), Rewards (`/rewards`), Leaderboard (`/leaderboard`)
> - Mentorship Workspace & Milestones (`/mentorships/:id`)
> - Admin Console (`/admin`)

---

## Production Deployment

### Option A: Single-Project Full-Stack Deployment on Vercel
1. **Database:** Provision a MongoDB Atlas cluster and copy your `MONGODB_URI`.
2. **Import into Vercel:** Import `shreesti14-byte/SkillSwap` in Vercel with **Root Directory** set to `.` (the repository root). The root [vercel.json](vercel.json) and [api/index.js](api/index.js) automatically build `frontend/dist` and route `/api/*` to the Express serverless handler.
3. **Environment Variables (in Vercel Project Settings):**
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = `<your MongoDB Atlas URI>`
   - `JWT_SECRET` = `<long random secret string>`
   - `COOKIE_SECURE` = `true`
   - `CLIENT_URL` = `https://<your-vercel-domain>.vercel.app`
4. **Seed Atlas (optional, once):**
   ```bash
   MONGODB_URI="<your MongoDB Atlas URI>" npm run seed --prefix backend
   ```

### Option B: Split Deployment (Render/Railway Backend + Vercel Frontend)
1. **Database:** Provision a MongoDB Atlas cluster and set `MONGODB_URI`.
2. **Backend (Render / Railway / Fly.io):**
   - Root directory: `backend`, start command: `npm start`.
   - Set `NODE_ENV=production`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend-domain.vercel.app`, and `COOKIE_SECURE=true`.
3. **Frontend (Vercel / Netlify):**
   - Root directory: `frontend`, build command: `npm run build`, output directory: `dist`.
   - Set `VITE_API_URL=https://your-backend-domain.com/api`.
