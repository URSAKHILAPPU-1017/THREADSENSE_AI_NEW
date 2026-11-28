# THREADSENSE AI 🧵⚡
### AI-Powered Personal Fashion, Digital Wardrobe, Styling & Clothing-Care Platform

[![Test Suite](https://img.shields.io/badge/Tests-119%2F119%20Passing-brightgreen.svg)](file:///server/personalization.stage11.test.ts)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%20Zero%20Errors-blue.svg)](file:///tsconfig.json)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](file:///LICENSE)
[![Deployment](https://img.shields.io/badge/Vercel-Production%20Ready-black.svg)](https://threadsense-psi.vercel.app/)

**Live Application:** [https://threadsense-psi.vercel.app/](https://threadsense-psi.vercel.app/)  
**GitHub Repository:** [https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI](https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI)

---

## 1. Executive Summary & Problem Statement

Modern consumers face a persistent paradox: **overflowing closets with "nothing to wear"**, rapid garment turnover, and garment deterioration caused by improper fabric maintenance. Fast-fashion algorithms push continuous purchases while ignoring what users already own.

**THREADSENSE AI** is an intelligent personal wardrobe, styling, clothing-care, and sustainability platform designed to maximize the value, lifespan, and aesthetic potential of your actual clothing collection. Unlike shopping apps, THREADSENSE AI treats your existing closet as the primary dataset—providing personalized outfit recommendations, color analysis, fit intelligence, fabric-compatible laundry planning, and Cost Per Wear (CPW) financial analytics.

---

## 2. Core Feature Roadmap (Stages 00 – 12)

| Stage | Module | Status | Highlights |
|---|---|---|---|
| **00** | Project Audit & Architecture Analysis | **VERIFIED** | Full codebase inspection, security scan, schema mapping |
| **01** | Core Bug Fixes & Wardrobe Sync | **VERIFIED** | Category normalization, duplicate key elimination, wear logging |
| **02** | Smart Digital Wardrobe | **VERIFIED** | AI clothing recognition, multi-attribute tagging, closet statistics |
| **03** | Personal Appearance & Colour Intelligence | **VERIFIED** | Seasonal palette matching, contrast scoring, optional face scanning |
| **04** | Body Profile & Fit Intelligence | **VERIFIED** | Non-judgmental fit preferences (Slim, Regular, Oversized), metric/imperial |
| **05** | Central AI Fashion Recommendation Engine | **VERIFIED** | Multi-factor transparent scoring, weather suitability, color harmony |
| **06** | Advanced AI Fashion Stylist | **VERIFIED** | Conversational stylist with intent extraction, 7-day calendar planner |
| **07** | Virtual Try-On & 3D Styling | **VERIFIED** | Three.js 3D avatar drape viewer, multi-angle rotation, zoom controls |
| **08** | Intelligent Clothing Care | **VERIFIED** | OCR care label symbol parser, fabric washing temperature rules |
| **09** | Smart Laundry Planner | **VERIFIED** | 11 lifecycle statuses, 5D pairwise compatibility, automatic load generator |
| **10** | Sustainability & Wardrobe Analytics | **VERIFIED** | Cost Per Wear (₹), 5-tier usage tiers, WRAP LCA environmental impact |
| **11** | Advanced Personalization & UX | **VERIFIED** | 10-step onboarding, centralized preferences, global search (Ctrl+K), notifications |
| **12** | System Integration, Security & Production | **VERIFIED** | Full regression testing (119/119 pass), production build, audit verification |

---

## 3. System Architecture

```mermaid
flowchart TD
    subgraph Client["React 19 SPA (Client)"]
        UI["Navigation & Views (Home, Closet, Stylist, 3D Canvas, Laundry, Sustainability, Settings)"]
        Modal["Modals: Onboarding Wizard, Global Search (Ctrl+K), Notification Center"]
        State["tRPC React Query Hooks & Local Cache"]
    end

    subgraph API["Backend API (Express & tRPC v11)"]
        Router["tRPC appRouter"]
        RecEngine["Recommendation Engine (server/recommendationEngine.ts)"]
        CareEngine["Clothing Care Engine (server/clothingCareEngine.ts)"]
        LaundryEngine["Laundry Planner Engine (server/laundryPlannerEngine.ts)"]
        SustEngine["Sustainability Engine (server/sustainabilityEngine.ts)"]
        PersEngine["Personalization Engine (server/personalizationEngine.ts)"]
    end

    subgraph Storage["Dual-Tier Persistence"]
        MySQL[("MySQL Database (Drizzle ORM)")]
        LocalJSON[("Local JSON Fallback (.data/*.json)")]
    end

    Client <-->|HTTP / JSON (tRPC)| API
    API <-->|Drizzle ORM Queries| MySQL
    API <-->|Failover / Offline Mirror| LocalJSON
```

---

## 4. Key Platform Capabilities

### 👗 Smart Digital Wardrobe & AI Recognition
- Automatic clothing detection: identifies category, subcategory, primary & secondary colors, fabric composition, pattern, and occasion.
- Real-time wear count logging and automated lifecycle updates.

### 🎨 Personal Appearance & Colour Intelligence
- Analyzes skin tone undertones (warm, cool, neutral) and contrast levels.
- Maps garments against seasonal palettes (Spring, Summer, Autumn, Winter).
- **100% Optional Portrait Mode:** Users can utilize manual swatches or wardrobe-only color harmonies without ever uploading a face photo.

### 🧵 Body Profile & Fit Guidance
- Non-biometric fit modeling: Regular, Slim, Relaxed, Oversized, Tailored.
- Zero mandatory measurements. Users control whether fit alignment weights recommendation scores.

### 👔 Central AI Recommendation Engine
- Synthesizes 5 independent suitability dimensions:
  1. Owned wardrobe availability (excludes items currently in laundry).
  2. Weather context (temperature, precipitation, humidity).
  3. Color harmony (monochromatic, complementary, analogous, neutral).
  4. Occasion appropriateness (Office, College, Casual, Wedding, Festive).
  5. Personal style affinity weights (adapts dynamically to user likes and dislikes).

### 🧼 Smart Laundry Planner & Automated Load Management
- **11 Garment Lifecycle States:** `Clean`, `Worn Once`, `Needs Wash`, `In Laundry Basket`, `Soaking`, `Washing`, `Drying`, `Ironing`, `Dry Cleaning`, `Ready to Fold`, `Ready to Wear`.
- **5-Dimensional Pairwise Compatibility Engine:**
  - *Fiber friction:* Protects delicate silks & wools from abrasive denims and hardware.
  - *Temperature thresholds:* Prevents shrinking cold-only garments in warm cycles.
  - *Dye bleed:* Segregates dark/saturated dyes from whites and pastels.
  - *Lint transfer:* Separates heavy cotton terry towels from synthetic knits.
- Automatic grouping into optimized wash loads with cycle time and temperature settings.

### 📊 Sustainability, Cost Per Wear & Life-Cycle Analytics
- Real-time calculation: $\text{Cost Per Wear} = \frac{\text{Purchase Price} + \text{Maintenance Costs}}{\text{Wear Count}}$
- 5-Tier Usage Classification: *Frequently Used*, *Occasionally Used*, *Rarely Used*, *Dormant*, and *Newly Added*.
- "Style More, Buy Less" gap analysis: revitalizes unworn pieces by pairing them with active staple items.
- Empirical carbon and water savings modeling adhering strictly to WRAP LCA textile benchmarks (zero fabricated statistics).

### ⚙️ Centralized Personalization, UX & Privacy Center
- 10-step skippable onboarding wizard with progress saving.
- Unified Master Dashboard featuring time-of-day greetings, live closet metrics, top daily outfit pick, and laundry status.
- Global Command Search (`Ctrl+K`) indexing wardrobe items, outfits, care tags, laundry loads, and expenses.
- Real-time notification center syncing active wash loads, drying alerts, and care reminders.
- **Privacy Control Center:**
  - One-click structured JSON data export.
  - One-click deletion of optional biometric and feedback data.
  - Transparent third-party AI processing disclosures.

---

## 5. Technology Stack

- **Frontend:** React 19, TypeScript, Vite 7, TailwindCSS v4, Framer Motion, Three.js (3D Canvas), Lucide Icons, Sonner.
- **Backend:** Express.js, tRPC v11, SuperJSON, Zod validation.
- **Database & Persistence:** MySQL via Drizzle ORM, with local JSON mirror for offline resilience.
- **AI & Vision:** Computer vision classification, care label OCR analysis, and natural language styling assistants.
- **Testing:** Vitest with full regression coverage across 17 test suites (119/119 passing tests).

---

## 6. Installation & Local Development

### Prerequisites
- **Node.js**: `v20.x` or higher
- **Package Manager**: `pnpm` (v10+ recommended)

### Setup Steps
```bash
# 1. Clone repository
git clone https://github.com/URSAKHILAPPU-1017/THREADSENSE_AI.git
cd THREADSENSE_AI

# 2. Install dependencies
pnpm install

# 3. Environment configuration
cp .env.example .env
# Edit .env with your database credentials and API keys

# 4. Run typecheck and test suite
pnpm check
pnpm test

# 5. Start development server
pnpm dev
```
Open `http://localhost:3000` in your web browser.

---

## 7. Environment Variables Reference

| Variable Name | Purpose | Classification |
|---|---|---|
| `DATABASE_URL` | MySQL connection string for Drizzle ORM | Secret |
| `JWT_SECRET` | Secret key for signing session authentication cookies | Secret |
| `BUILT_IN_FORGE_API_KEY` | API Key for LLM, vision, and image processing services | Secret |
| `OPENAI_API_KEY` | Optional secondary AI provider fallback key | Secret |
| `VITE_APP_ID` | Client OAuth application identifier | Public |
| `OAUTH_SERVER_URL` | OAuth identity provider endpoint | Public |
| `OWNER_OPEN_ID` | Administrative account identifier | Public |

---

## 8. Verification & Quality Assurance

All 17 test suites pass with 100% success rate:

```
 ✓ server/laundry.stage09.test.ts (16 tests)
 ✓ server/sustainability.stage10.test.ts (19 tests)
 ✓ server/personalization.stage11.test.ts (15 tests)
 ✓ server/clothingCare.stage08.test.ts (15 tests)
 ✓ server/wardrobe.stage02.test.ts (6 tests)
 ✓ server/recommendation.stage05.test.ts (7 tests)
 ✓ server/wardrobe.core.test.ts (5 tests)
 ✓ server/bodyProfile.stage04.test.ts (6 tests)
 ✓ server/stylist.stage06.test.ts (7 tests)
 ✓ server/appearance.stage03.test.ts (6 tests)
 ✓ server/virtualTryOn.stage07.test.ts (7 tests)
 ✓ server/wardrobe.e2e.test.ts (1 test)
 ✓ shared/threadsense-refinement.test.ts (3 tests)
 ✓ server/auth.logout.test.ts (1 test)
 ✓ shared/acceptance-regression.test.ts (2 tests)
 ✓ shared/duplicate-key-regression.test.ts (2 tests)
 ✓ shared/threadview-asset.test.ts (1 test)

 Test Files  17 passed (17)
      Tests  119 passed (119)
```

---

## 9. Security, Privacy & Compliance

1. **Zero Forced Biometrics:** Face photographs and body measurements are never required to use styling or wardrobe features.
2. **Data Portability:** Users can download their complete record history in open JSON format at any time.
3. **Genuine Erasure:** Deleting optional personal data immediately removes facial images, body fit records, avatar customizations, and style feedback history from both database and local mirrors.
4. **Input Validation:** All API inputs are strictly sanitized via server-side Zod schemas, mitigating injection and unauthorized property overwrites.
5. **Session Safety:** Authentication uses HTTP-only, secure, SameSite cookies with cryptographically signed tokens.

---

## 10. License

This project is licensed under the MIT License — see the [LICENSE](file:///LICENSE) file for details.
