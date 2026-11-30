# THREADSENSE AI

> AI-Powered Personal Wardrobe, Styling Intelligence, and Garment Care Platform

[![Test Suite](https://img.shields.io/badge/Tests-119%2F119%20Passing-brightgreen.svg)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%20Zero%20Errors-blue.svg)]()
[![License](https://img.shields.io/badge/License-MIT-purple.svg)]()

**GitHub Repository:** [https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git](https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git)

---

## 1. Project Overview

**THREADSENSE AI** is an intelligent personal fashion and clothing lifecycle platform. Modern consumers often face overflowing wardrobes yet struggle with daily outfit selection, premature fabric degradation, and unsustainable garment turnover. 

THREADSENSE AI transforms your physical clothing collection into a digitized, actionable system. It delivers:
- **Intelligent Wardrobe Digitization:** Automatic clothing classification from photos.
- **Personal Colour & Fit Harmony:** Seasonal palette detection and fit preference alignment with optional biometrics.
- **Context-Aware Recommendations:** Outfits generated from owned garments matching occasion, weather, and laundry availability.
- **Textile Care & Smart Laundry Planning:** Automated wash load generation preventing fabric damage and color bleed.
- **Cost-Per-Wear & Sustainability Metrics:** Transparent lifecycle and financial analytics.

---

## 2. Key Features

### 👗 Smart Digital Wardrobe
- **Multi-Attribute Recognition:** Analyzes garment photos to extract clothing category, subcategory, primary/secondary colors, fabric material, and pattern.
- **Wear Tracking & Lifecycle:** Logs real-time wear frequency and tracks garments across 11 lifecycle statuses.
- **Closet Inventory Filtering:** Search and filter by category, condition, formality, and color palette.

### 🎨 Personal Colour Intelligence
- **Seasonal Analysis:** Evaluates undertones (warm, cool, neutral) and contrast levels to match Spring, Summer, Autumn, or Winter palettes.
- **Privacy-First Workflow:** Face photo uploads are completely optional; users can utilize manual tone swatches or closet-based inferences.

### 🧵 Body Profile & Fit Guidance
- **Custom Fit Modeling:** Set fit preferences (Slim, Regular, Relaxed, Oversized, Tailored) by clothing category.
- **Unit Flexibility:** Seamless metric and imperial unit conversions with complete data erasure controls.

### 👔 Central AI Recommendation Engine
- **Transparent Multi-Factor Scoring:** Combines color harmony, occasion appropriateness, and weather context.
- **Laundry Exclusion:** Automatically filters out garments marked as dirty or currently in wash cycles.

### 💬 Conversational Fashion Stylist
- **Natural Language Consultation:** Understands requests like *"Suggest a casual college outfit using my white shirt"* and returns combinations using real wardrobe items.
- **Wardrobe Gap Analysis:** Identifies missing foundational staples and suggests re-wearing underutilized pieces.

### 🕶️ Virtual Try-On & 3D Styling
- **Interactive Three.js Drape Viewer:** Rotate, zoom, and inspect outfits on 3D customizable human avatars.
- **Virtual Studio:** Generative try-on pipeline with local canvas composite fallbacks.

### 🧼 Intelligent Clothing Care & Laundry Planning
- **Care Label Parser:** Decodes textile care symbols into washing, drying, and ironing guidelines.
- **Smart Load Generation:** Groups dirty items into color-safe and fabric-safe batches to prevent lint transfer and dye bleeding.

### 📊 Sustainability & Cost Per Wear Analytics
- **Cost Per Wear (CPW):** Real-time financial metric calculated from actual purchase prices and logged wear counts.
- **Environmental Impact Estimation:** Calculates estimated carbon avoided and water saved based on WRAP textile life-cycle benchmarks.

### ⚙️ Centralized Personalization & Privacy
- **10-Step Onboarding:** Fully skippable onboarding wizard.
- **Global Search (`Ctrl+K`):** Instantly search across garments, loads, care guides, and plans.
- **Privacy Control Center:** One-click JSON data export and complete biometric data deletion.

---

## 3. Technology Stack

- **Frontend:** React 19, TypeScript 5.9, Vite 7, Tailwind CSS 4, Radix UI Primitives, Lucide Icons, Three.js 0.186, Framer Motion, Sonner.
- **Backend:** Node.js (v20+ / v24), Express 4, tRPC v11, Zod, SuperJSON.
- **Database & ORM:** MySQL, Drizzle ORM, resilient local JSON storage fallback (`.data/` / `/tmp/.data`).
- **Asset Storage:** AWS S3 SDK (`@aws-sdk/client-s3`), presigned URLs, local/serverless disk fallback.
- **Testing & Quality Assurance:** Vitest with process-fork isolation (`--pool=forks`), 17 test suites (119/119 tests passing).
- **Deployment Platform:** Vercel (Vite SPA output + Serverless Node.js Express entrypoint).

---

## 4. Project Architecture

```mermaid
flowchart TD
    subgraph Frontend["Client-Side SPA (React 19 + Vite 7)"]
        UI["Main Application View (Home.tsx)"]
        Modals["Global Search (Ctrl+K) & Notification Center"]
        Studio["Three.js 3D Drape Canvas (ThreadView3D.tsx)"]
        QueryHooks["tRPC React Query Hooks & State"]
    end

    subgraph ServerlessAPI["Serverless Backend (api/index.ts)"]
        ExpressApp["Express Serverless Handler"]
        HealthEndpoint["/api/health & /api Status"]
        TRPCRouter["tRPC appRouter (server/routers.ts)"]
    end

    subgraph Engines["Core Business Logic Engines"]
        RecEngine["Recommendation Engine"]
        CareEngine["Clothing Care Engine"]
        LaundryEngine["Laundry Planner Engine"]
        SustEngine["Sustainability Engine"]
        PersEngine["Personalization Engine"]
        StorageEngine["Storage Dispatcher (server/storage.ts)"]
    end

    subgraph DataLayer["Persistence & Storage Layer"]
        MySQLDB[("MySQL Database (Drizzle ORM)")]
        LocalMirror[("Resilient Fallback (.data / /tmp/.data)")]
        S3Storage[("AWS S3 / Cloudflare R2")]
    end

    UI --> QueryHooks
    QueryHooks <-->|HTTP / JSON / tRPC| ExpressApp
    ExpressApp --> HealthEndpoint
    ExpressApp --> TRPCRouter
    TRPCRouter --> Engines
    Engines <--> MySQLDB
    Engines <--> LocalMirror
    StorageEngine <--> S3Storage
```

---

## 5. Project Folder Structure

```
THREADSENSE_AI/
├── api/
│   └── index.ts                 # Vercel serverless Express entrypoint (/api/trpc, /api/health)
├── client/
│   ├── public/                  # Static assets, 3D GLB models, logos, wardrobe previews
│   └── src/
│       ├── components/          # Reusable UI components (Search, Notifications, 3D Canvas)
│       ├── pages/               # Application views (Home.tsx main master view)
│       ├── App.tsx              # Root component & providers
│       ├── main.tsx             # DOM mounting
│       └── index.css            # Tailwind CSS 4 styling entry
├── drizzle/
│   ├── schema.ts                # Drizzle ORM MySQL schema definitions
│   └── migrations/              # SQL migration snapshots
├── server/
│   ├── _core/                   # Context, cookies, env loader, OAuth, storage proxy
│   ├── advancedStylist.ts       # Natural language conversational stylist
│   ├── appearanceAnalysis.ts    # Skin tone undertone and seasonal color palette engine
│   ├── bodyFitIntelligence.ts   # Fit calculations and unit conversion logic
│   ├── clothingCareEngine.ts    # Fabric care guidelines and symbol parser
│   ├── clothingRecognition.ts   # AI garment vision categorization logic
│   ├── db.ts                    # Dual-persistence database layer (MySQL + JSON mirror)
│   ├── laundryPlannerEngine.ts  # Sorting and automated load planner
│   ├── personalizationEngine.ts # User preferences, onboarding, and dashboard aggregation
│   ├── recommendationEngine.ts  # Multi-factor transparent outfit scoring
│   ├── routers.ts               # Central tRPC appRouter connecting 14 sub-routers
│   ├── storage.ts               # AWS S3 and serverless asset storage dispatcher
│   ├── sustainabilityEngine.ts  # Cost Per Wear and environmental impact calculators
│   ├── virtualTryOn.ts          # Generative try-on and 3D session pipeline
│   └── *.test.ts                # 17 automated test suites
├── shared/
│   ├── const.ts                 # Shared constants and cookie names
│   └── threadsense-refinement.ts# Hierarchies, color tokens, and condition maps
├── .env.example                 # Safe environment variable configuration template
├── package.json                 # Project dependencies and operational scripts
├── tsconfig.json                # Strict TypeScript configuration
├── vercel.json                  # Vercel serverless build and routing configuration
└── vite.config.ts               # Vite 7 build configuration
```

---

## 6. System Requirements

- **Operating System:** Windows 10/11, macOS, or Linux.
- **Node.js Runtime:** `v20.x` or `v24.x` (tested on Node.js v24.11.0).
- **Package Manager:** `pnpm` (v10.4+ recommended).
- **Git:** Git 2.40+ installed and configured.

---

## 7. Installation Guide (Windows PowerShell)

Open Windows PowerShell and run:

```powershell
# 1. Clone repository
git clone https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git
Set-Location -Path THREADSENSE_AI_NEW

# 2. Install dependencies with lockfile verification
pnpm install --frozen-lockfile

# 3. Configure local environment variables
Copy-Item -Path .env.example -Destination .env

# 4. Run type checking and test suite
pnpm check
pnpm test

# 5. Launch local development server
pnpm dev
```

The application will start at `http://localhost:3000`.

---

## 8. Environment Variables Reference

Configure these in `.env` locally or in Vercel Project Settings > Environment Variables:

| Variable | Description | Required in Production | Default / Example |
|---|---|---|---|
| `DATABASE_URL` | MySQL connection string for Drizzle ORM | **Yes** | `mysql://user:pass@host:3306/threadsense` |
| `JWT_SECRET` | 32+ character random secret for signing auth session cookies | **Yes** | Random 32+ character string |
| `BUILT_IN_FORGE_API_KEY` | API Key for AI vision and styling consultations | Recommended | OpenAI or Forge API key |
| `BUILT_IN_FORGE_API_URL` | Endpoint for AI services | Optional | `https://api.openai.com` |
| `AWS_ACCESS_KEY_ID` | AWS IAM Access Key for S3 image uploads | Recommended | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM Secret Key for S3 image uploads | Recommended | `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY` |
| `AWS_REGION` | AWS Region for S3 Bucket | Recommended | `us-east-1` |
| `AWS_S3_BUCKET` | S3 Bucket name for permanent wardrobe storage | Recommended | `threadsense-assets` |
| `AWS_S3_ENDPOINT` | Optional custom S3 endpoint (Cloudflare R2 / MinIO) | Optional | `https://<account-id>.r2.cloudflarestorage.com` |
| `PORT` | Local server port | Optional | `3000` |

---

## 9. Running the Application

| Operational Command | Purpose |
|---|---|
| `pnpm dev` | Starts Vite client and Node server in development mode. |
| `pnpm check` | Runs strict TypeScript verification without emitting output (`tsc --noEmit`). |
| `pnpm test` | Runs the Vitest test suite with process-fork isolation across 17 test suites. |
| `pnpm build` | Compiles frontend assets to `dist/public/` and bundles server code to `dist/index.js`. |
| `pnpm start` | Runs the bundled production build locally (`node dist/index.js`). |

---

## 10. API Documentation & tRPC Integration

All API operations communicate over tRPC v11 via HTTP POST/GET requests at `/api/trpc`.

### Primary Sub-Routers:
- **`wardrobe`**: `list`, `stats`, `uploadAndRecognize`, `update`, `delete`, `archive`, `restore`, `logWear`.
- **`colourProfile`**: `getProfile`, `analyzeFacePhoto`, `setManualProfile`, `setWardrobeOnlyProfile`, `deleteFacePhoto`, `deleteProfile`.
- **`bodyProfile`**: `getProfile`, `saveProfile`, `toggleRecommendationEffect`, `deleteProfile`.
- **`recommendation`**: `generate`, `getFeedbacks`, `submitFeedback`.
- **`stylist`**: `consult`, `getConversationHistory`, `getWardrobeGaps`, `savePlan`.
- **`virtualStyling`**: `getAvatarProfile`, `saveAvatarProfile`, `requestVirtualTryOn`, `getTryOnSessions`.
- **`clothingCare`**: `getOverview`, `getWardrobeCareList`, `getCareProfile`, `saveCareProfile`.
- **`laundry`**: `getOverview`, `getGarments`, `generatePlan`, `createLoad`, `updateLoadStatus`.
- **`sustainability`**: `getOverview`, `getUtilization`, `getCostPerWearList`, `logWear`, `addExpense`.
- **`personalization`**: `getPreferences`, `savePreferences`, `getPrivacySettings`, `updatePrivacySettings`, `exportUserData`, `deleteOptionalData`.
- **`notifications`**: `list`, `markRead`, `markAllRead`, `dismiss`.
- **`search`**: `globalSearch`.
- **`dashboard`**: `summary`.
- **`auth`**: `me`, `logout`.

### Standalone Health Check:
- `GET /api/health` returns `{ "status": "ok", "app": "THREADSENSE AI", "timestamp": "..." }`.
- `GET /api` returns API status and endpoint directory.

---

## 11. Database Configuration & Migrations

The database layer utilizes **Drizzle ORM** with the `mysql2` driver.
- Schema definitions reside in `drizzle/schema.ts`.
- Database migrations can be generated and applied with:
  ```powershell
  pnpm drizzle-kit generate
  pnpm drizzle-kit migrate
  ```
- **Serverless Resilience:** When running in serverless environments, connection instances are pooled efficiently. If an external database connection is temporarily unavailable, the app activates the resilient local JSON store in `/tmp/.data/` to prevent crashes.

---

## 12. Deployment on Vercel

### Step-by-Step Deployment Instructions:
1. Push your code to the GitHub repository: `https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git`.
2. Log in to [Vercel](https://vercel.com) and click **"Add New" > "Project"**.
3. Under **Import Git Repository**, select **`THREADSENSE_AI_NEW`**.
4. Configure Project Settings:
   - **Framework Preset:** `Vite` (automatically detected).
   - **Root Directory:** `./`
   - **Build Command:** `pnpm build`
   - **Output Directory:** `dist/public`
5. Configure Environment Variables in Vercel:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `BUILT_IN_FORGE_API_KEY`
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET` (if using S3).
6. Click **"Deploy"**.
7. Once deployed, verify your deployment by navigating to:
   - `https://your-project.vercel.app/api/health` (should return JSON `{ "status": "ok" }`).
   - `https://your-project.vercel.app/` (should display the full user interface).

---

## 13. Security & Privacy Architecture

- **Session Authentication:** Signed session cookies using standard `SameSite=Lax`, `Secure`, and `HttpOnly` flags.
- **Data Protection:** No credentials or API keys are committed to Git. `.gitignore` strictly excludes `.env*`, `.data/`, `dist/`, and `node_modules/`.
- **User Isolation:** All database procedures strictly enforce `userId` filtering.
- **Biometric Consent:** Face photographs and body measurements are completely optional with explicit consent confirmation required.
- **Right to Erasure:** Users can permanently delete their biometric records and preferences via the Settings & Privacy Center.

---

## 14. Troubleshooting

| Symptom | Cause | Solution |
|---|---|---|
| `pnpm check` throws type errors | Mismatched node typings | Run `pnpm install` and ensure `tsc --noEmit` runs with TypeScript 5.9+. |
| Tests fail with worker errors on Node 24 | ESM module resolution in thread workers | Ensure `package.json` test script specifies `--pool=forks`. |
| Image uploads disappear after deployment | Ephemeral serverless container storage | Configure AWS S3 credentials (`AWS_S3_BUCKET`, etc.) in Vercel environment variables. |
| Database connection times out | MySQL firewall or incorrect connection string | Check that your MySQL provider allows connections from `0.0.0.0/0` or Vercel IPs. |

---

## 15. Future Enhancements

- Webhook integration for smart washing machines (Home Assistant / Matter standard).
- Multi-user family wardrobe sharing with permission controls.
- Barcode scanning integration for retail garment tracking.
- Native mobile companion application using React Native.

---

## 16. Author and Project Information

- **Project:** THREADSENSE AI
- **Repository:** [https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git](https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI_NEW.git)
- **Maintainer:** URSAKHILAPPU-1017

---

## 17. License

This project is licensed under the **MIT License**. See the project repository for full license details.
