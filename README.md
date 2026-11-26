# THREADSENSE AI 🧵⚡

> **AI-Powered Personal Styling, Interactive 3D Garment Refinement, and Automated Wardrobe Intelligence.**

THREADSENSE AI is a full-stack, state-of-the-art web application that combines computer vision confidence scoring, dynamic 3D model visualization, AI-driven outfit recommendation engines, and seamless wardrobe organization.

---

## 🚀 Tech Stack

- **Frontend**: React 19, TypeScript, Vite 7, TailwindCSS v4, Framer Motion, Three.js (3D Canvas Rendering), Lucide Icons, Wouter Routing.
- **Backend API**: Express.js, tRPC v11, Node.js, SuperJSON.
- **Database & ORM**: MySQL with Drizzle ORM and Drizzle Kit migrations.
- **Authentication**: OAuth 2.0 with JWT / Bearer session tokens.
- **AI Integrations**: OpenAI / Forge API LLM invocations, automated image generation, voice transcription, and computer vision attribute confidence analysis.

---

## 🛠️ Project Structure

```
THREADSENSE_AI/
├── api/                   # Vercel Serverless Function entrypoint
│   └── index.ts
├── client/                # React SPA Frontend
│   └── src/
│       ├── components/    # 3D Garment Viewers, Map, UI primitives
│       ├── contexts/      # Theme and State Providers
│       ├── pages/         # Home, Overview, Wardrobe, Style Lab, ThreadView, Planner
│       └── App.tsx        # Client Wouter Router & Main Layout
├── server/                # Express & tRPC Backend
│   ├── _core/             # Auth, Cookies, Env, LLM, Storage Proxy
│   ├── db.ts              # Drizzle ORM Database Connection
│   └── routers.ts         # tRPC API Routers
├── shared/                # Shared Types, Refinement Algorithms, and Schemas
├── drizzle/               # Database Schema & Migration files
├── vercel.json            # Vercel Serverless Deployment Configuration
├── vite.config.ts         # Vite Frontend & Dev Server Configuration
└── package.json           # Scripts & Dependencies
```

---

## ⚙️ Requirements

- **Node.js**: `v20.x` or higher
- **Package Manager**: `pnpm` (v10+ recommended) or `npm`
- **Database**: MySQL (compatible database or serverless MySQL service like PlanetScale / AWS RDS)

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` for local development:

```bash
cp .env.example .env
```

| Variable | Description | Type |
|---|---|---|
| `DATABASE_URL` | MySQL connection string for Drizzle ORM | Secret |
| `JWT_SECRET` | Secret key used for signing session JWT tokens | Secret |
| `VITE_APP_ID` | OAuth application identifier | Public |
| `OAUTH_SERVER_URL` | OAuth authentication server URL | Public |
| `VITE_OAUTH_PORTAL_URL` | Client OAuth login portal URL | Public |
| `OWNER_OPEN_ID` | Admin account identifier | Public |
| `BUILT_IN_FORGE_API_KEY` | API Key for AI LLM and Image services | Secret |
| `BUILT_IN_FORGE_API_URL` | Optional custom base URL for AI services | Optional |

---

## 🏃 Local Installation & Development

1. **Install Dependencies**:
   ```bash
   pnpm install
   ```

2. **Run Development Server**:
   ```bash
   pnpm dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Run Type Checks & Tests**:
   ```bash
   pnpm check
   pnpm test
   ```

4. **Build Production Bundle Locally**:
   ```bash
   pnpm build
   ```

5. **Start Production Server Locally**:
   ```bash
   pnpm start
   ```

---

## 🌐 Vercel Production Deployment Guide

### 1. Push to GitHub
Ensure the code is committed and pushed to your repository:
```bash
git push -u origin main
```

### 2. Import Project in Vercel
1. Log in to [Vercel Dashboard](https://vercel.com).
2. Click **Add New...** → **Project**.
3. Select the repository: `URSAKHILAPPU-1017/THREADSENSE_AI`.

### 3. Configure Framework & Build Settings
- **Framework Preset**: `Vite` (automatically detected)
- **Root Directory**: `./`
- **Build Command**: `pnpm build`
- **Output Directory**: `dist/public`

### 4. Add Environment Variables in Vercel
Under **Environment Variables**, add the required production keys:
- `DATABASE_URL`
- `JWT_SECRET`
- `VITE_APP_ID`
- `OAUTH_SERVER_URL`
- `VITE_OAUTH_PORTAL_URL`
- `OWNER_OPEN_ID`
- `BUILT_IN_FORGE_API_KEY`

### 5. Deploy
Click **Deploy**. Vercel will build the SPA, bundle the serverless functions in `/api`, and deploy the application live.

---

## 📄 License

This project is licensed under the MIT License.
