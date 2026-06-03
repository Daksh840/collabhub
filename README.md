# CollabHub

> An AI-powered marketplace that connects Indian brands with micro-influencers on Instagram and YouTube — from discovery to signed contract to paid invoice, all in one app.

[![License](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-20.x-green.svg)](#)
[![TypeScript](https://img.shields.io/badge/typescript-strict-blue.svg)](#)
[![Stack](https://img.shields.io/badge/stack-Expo%20%7C%20Next.js%20%7C%20Express%20%7C%20Supabase-purple.svg)](#)

---

## What is CollabHub?

Imagine you run a small clothing brand in Mumbai and want to work with five fashion creators on Instagram. Today, you'd hunt them on WhatsApp, haggle over DMs, hope they don't ghost, and pray the payment goes through. **CollabHub replaces all of that with one app.**

- **For brands:** Post a campaign → see AI-ranked creators who actually fit → chat, contract, and pay — all in-app.
- **For creators:** Get matched to campaigns that suit your niche and audience → apply with one tap → know you'll be paid (we hold the money in escrow until you deliver).

Built specifically for the **Indian market**: prices in INR, payments via Razorpay (UPI, NetBanking, RuPay), creators in Indian niches, schedules in IST.

---

## Table of Contents

- [What is CollabHub?](#what-is-collabhub)
- [How AI Matching Works (Plain English)](#how-ai-matching-works-plain-english)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [Payments & Escrow Flow](#payments--escrow-flow)
- [Security](#security)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Testing](#testing)
- [Contributing](#contributing)

---

## How AI Matching Works (Plain English)

This is the heart of CollabHub. When a brand opens "Discover Influencers," they don't see a random list — they see creators **ranked by how well they fit the campaign**. Here's the story behind that ranking.

### The problem

A skincare brand looking for "wellness creators in India who do Reels for under ₹5,000" cannot describe that in a simple SQL `WHERE` clause. The match isn't just exact tags — "yoga" and "ayurveda" and "self-care" are all neighbours of "wellness." The brand also cares about audience country, follower size, engagement rate, and budget. **It's a fuzzy, multi-dimensional problem.**

### Our solution: a two-stage AI pipeline

#### Stage 1 — Turn text into numbers (embeddings)

Every influencer profile and every campaign gets turned into a list of 1,536 numbers — called an **embedding**.

We do this by sending the profile text (bio + niches + content types + target countries) to OpenAI's **`text-embedding-ada-002`** model. The model returns a 1,536-dimensional vector that captures the *meaning* of the text. Two creators with similar bios end up with similar vectors, even if they use different words.

These vectors are stored in PostgreSQL using the **`pgvector`** extension — so the AI data lives in the same database as everything else. No separate vector store like Pinecone to operate.

This happens **in the background**: when an influencer updates their profile, a BullMQ job (running on Upstash Redis) picks it up and regenerates the embedding within minutes. The user never waits.

#### Stage 2 — Score every match across six factors

When a brand asks "show me the best creators for this campaign," we run a scoring function for each influencer–campaign pair. The score is between 0.0 and 1.0 and combines **six factors with fixed weights**:

| Factor                | Weight | What it measures                                                                 |
| --------------------- | ------ | -------------------------------------------------------------------------------- |
| **Niche fit**         | 30%    | How similar the influencer's content is to what the campaign needs. Uses **cosine similarity** between the two embeddings. Falls back to direct tag overlap if embeddings aren't ready yet. |
| **Audience fit**      | 25%    | How much the influencer's target countries overlap with the campaign's target countries. |
| **Platform fit**      | 20%    | Does the influencer post on the required platform (Instagram, YouTube, TikTok)? And does their content type match (Reel, Story, Post, Video)? |
| **Follower fit**      | 15%    | Is the influencer in the right follower bucket (nano / micro / mid / macro)? Bonus points for high engagement rate (5%+ ER = max). |
| **Budget fit**        | 7%     | Does the influencer's typical price land inside the brand's budget? Within 1.5× = partial credit. |
| **Historical record** | 3%     | Average past rating from other brands. New influencers get a neutral baseline so they aren't penalised. |

The final score is the weighted sum. Brands see the top 20 creators ranked by this score.

#### The clever bit: **fuzzy meets strict**

- **Embeddings alone are too loose.** A fashion macro-influencer with the wrong budget would still rank high because their bio "sounds right."
- **Hard rules alone are too brittle.** Exact tag matches miss semantic neighbours — "yoga" and "wellness" should match.

By combining both — embeddings for fuzzy semantic similarity, and a six-factor score for hard business rules — we get **recall *and* precision**.

#### Caching, so it's fast

Computing a score takes a few hundred milliseconds. We cache the top-20 lists in **Redis** (Upstash) for 1 hour per influencer/campaign. A "Discover" page open feels instant. When an influencer updates their profile, we invalidate their cache and the next request recomputes.

#### Why we chose this design (and not just LLMs)

We could have asked GPT "is this creator a good match?" for every pair. Three reasons we didn't:

1. **Cost:** an embedding lookup is ~$0.0001. A GPT call is ~$0.01. At 10,000 influencers × 1,000 campaigns, that's the difference between **a dollar and a thousand dollars** per ranking pass.
2. **Speed:** embeddings + math are sub-second. GPT calls are 1–3 seconds each.
3. **Determinism:** the six-factor score is auditable. We can explain *exactly* why a creator ranked where they did. GPT outputs are harder to defend to a brand who asks "why did you show me this person?"

For the *explanation* layer (the "why this match?" copy that brands see), we **do** use GPT-4o — but only on demand, only for the one match the brand clicked into.

#### File reference

If you want to read the code:
- **`apps/backend/src/services/ai/matching.service.ts`** — the scoring engine (the file to read for an interview).
- **`apps/backend/src/services/ai/brief.service.ts`** — GPT-3.5 turns a brand's rough notes into a polished campaign brief.
- **`apps/backend/src/workers/index.ts`** — the BullMQ workers that keep embeddings fresh.

---

## Features

- **AI-Ranked Discovery** — six-factor scoring with OpenAI embeddings + pgvector
- **Campaign Wizards** — brands draft campaigns with AI-generated briefs (GPT-3.5)
- **In-App Messaging** — Supabase Realtime, one conversation per application, read receipts
- **Escrow Payments** — Razorpay holds funds until milestones are delivered; RazorpayX for payouts
- **Subscriptions** — Starter ₹2,999 / Growth ₹5,999 / Agency ₹9,999 / Influencer Pro ₹499
- **AI Media Kit Generation** — Pro influencers get an auto-generated PDF media kit (pdfkit + GPT copy)
- **Push Notifications** — Expo Notifications across iOS and Android
- **Observability** — Sentry on backend + mobile, Winston structured logs, Discord ops alerts
- **Two Onboarding Wizards** — 3 steps for brands, 5 steps for influencers
- **Role-Aware UI** — single mobile binary serves both brand and influencer flows
- **Admin Dashboard** — moderation, dispute resolution, payment auditing
- **Biometric Auth** — Face ID / Touch ID before sensitive actions
- **Root Detection** — warns users on jailbroken devices
- **GDPR / DPDP Compliance** — data export and delete endpoints

---

## Tech Stack

| Layer            | Choice                                              | Why                                                                          |
| ---------------- | --------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Mobile**       | React Native + Expo SDK 51                          | One codebase for iOS + Android, OTA updates via EAS                          |
| **Navigation**   | Expo Router (file-based)                            | Type-safe routes, deep linking, Next.js-like mental model                    |
| **State**        | Zustand + React Query v5                            | Zustand for UI state, React Query for server cache                           |
| **Styling**      | NativeWind v4 (Tailwind for RN)                     | Same design tokens shared with admin                                         |
| **Admin**        | Next.js 14 (App Router) + shadcn-style components   | Server components for fast dashboards, Vercel deploy                         |
| **Backend**      | Node 20 + Express + TypeScript (strict)             | Mature, low surprise, easy to deploy anywhere                                |
| **Database**     | PostgreSQL (Supabase) + **pgvector**                | Single DB for relational + vector workloads                                  |
| **Auth**         | Supabase Auth (JWT, email + OTP)                    | Free at our scale, RLS uses the same JWT                                     |
| **Realtime**     | Supabase Realtime                                   | Chat + notifications fan-out via Postgres LISTEN/NOTIFY over WebSocket       |
| **AI**           | OpenAI `text-embedding-ada-002` + `gpt-3.5-turbo` + `gpt-4o` | Embeddings cheap, gpt-3.5 for briefs, gpt-4o for explanations          |
| **Payments**     | Razorpay (orders + subscriptions) + RazorpayX (payouts) | India-native: UPI, NetBanking, RuPay                                     |
| **Queues**       | BullMQ on Upstash Redis                             | Async embedding updates, match refresh, stats rollups                        |
| **Scheduler**    | node-cron                                           | Campaign expiry, weekly digests, stuck-escrow alerts                         |
| **Push**         | Expo Notifications + `expo-server-sdk`              | One SDK for APNs + FCM                                                       |
| **Email**        | Resend                                              | Modern, generous free tier                                                   |
| **Errors**       | Sentry (`@sentry/node` + `@sentry/react-native`)    | Errors, breadcrumbs, performance traces                                      |
| **Logs**         | Winston                                             | JSON in prod, colourised in dev                                              |
| **Monorepo**     | pnpm workspaces                                     | Single lockfile, hoisted node_modules, shared TypeScript types               |
| **CI/CD**        | GitHub Actions                                      | 7 workflows with path filtering per app                                      |

---

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Mobile (Expo)  │    │ Admin (Next.js) │    │ Landing (HTML)  │
│ Brands + Infl.  │    │   Moderators    │    │ GitHub Pages    │
└────────┬────────┘    └────────┬────────┘    └─────────────────┘
         │ HTTPS + Realtime     │ HTTPS
         ▼                      ▼
   ┌───────────────────────────────────┐
   │   Express API (Render, Singapore) │
   │   /api/v1/*   Node 20 + TS strict │
   │   Auth, rate limit, webhook HMAC  │
   └────┬──────────────┬───────────┬───┘
        │              │           │
        ▼              ▼           ▼
   ┌─────────┐   ┌──────────┐  ┌──────────┐
   │Supabase │   │ Upstash  │  │ External │
   │Postgres │   │  Redis   │  │ OpenAI   │
   │+pgvector│   │ +BullMQ  │  │ Razorpay │
   │+RLS+RT  │   │          │  │ Resend   │
   └─────────┘   └──────────┘  │ Sentry   │
                               └──────────┘
```

**Why this shape?** The backend is the only place that holds the Supabase service-role key. All privileged operations (Razorpay webhooks, AI calls, payouts) funnel through it. Clients use the anon key and Postgres Row-Level Security is a second wall. Redis isolates async work from the request path.

---

## Project Structure

```
collab-hub/
├── apps/
│   ├── mobile/                    # Expo React Native (Android-first)
│   │   ├── app/                   # Expo Router screens
│   │   │   ├── (auth)/            # Login, signup, password reset
│   │   │   ├── (onboarding)/      # Brand 3-step / Influencer 5-step
│   │   │   ├── (tabs)/            # Role-aware tab navigator
│   │   │   ├── (app)/             # Messages, notifications, subscription
│   │   │   ├── campaign/          # Campaign create + detail
│   │   │   ├── contract/          # Contract detail + signing
│   │   │   └── _layout.tsx        # Root: providers, auth gate, error boundary
│   │   └── src/                   # config, services, stores, hooks, components
│   │
│   ├── backend/                   # Express API (port 3001, /api/v1/*)
│   │   └── src/
│   │       ├── config/            # env, supabase, redis, openai, razorpay, sentry
│   │       ├── middleware/        # auth, errorHandler, validate, rateLimiter
│   │       ├── routes/            # auth, campaigns, applications, ai, payments…
│   │       ├── controllers/       # thin — parse, call service, format response
│   │       ├── services/          # business logic (including ai/matching.service.ts)
│   │       ├── workers/           # BullMQ workers + node-cron scheduler
│   │       ├── emails/            # Resend HTML templates
│   │       └── utils/             # Winston logger
│   │
│   └── admin/                     # Next.js 14 admin panel (Vercel)
│       └── src/app/(dashboard)/   # users, campaigns, disputes, payments, reports
│
├── packages/
│   ├── shared-types/              # TypeScript interfaces shared by mobile + backend
│   └── ui-components/             # Reusable React Native primitives
│
├── supabase/
│   ├── migrations/                # 18 SQL migrations — schema, RLS, indexes
│   └── seed/                      # Dev seed data
│
├── docs/                          # architecture.md, api.md, privacy-policy.md…
├── .github/workflows/             # 7 CI/CD workflows
├── render.yaml                    # Render Blueprint for backend deploy
├── docker-compose.prod.yml        # Local prod-like stack
└── pnpm-workspace.yaml
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 18 (20 LTS recommended)
- **pnpm** >= 9 (`npm install -g pnpm`)
- **Expo CLI** for mobile development
- A **Supabase** project ([supabase.com](https://supabase.com))
- A **Razorpay** account with the four subscription plans created
- An **OpenAI** API key
- An **Upstash Redis** instance
- A **Resend** API key

### Install & Run

```bash
# 1. Clone
git clone https://github.com/daksh840/collabhub.git
cd collabhub

# 2. Install
pnpm install

# 3. Configure env
cp apps/backend/.env.example apps/backend/.env
cp apps/mobile/.env.example apps/mobile/.env
# Fill in real values in both .env files

# 4. Build shared types
pnpm build:types

# 5. Run database migrations against your Supabase project
supabase db push

# 6. Start the backend (port 3001)
pnpm dev:backend

# 7. Start the mobile app (separate terminal)
pnpm dev:mobile

# 8. Start the admin (separate terminal)
pnpm --filter @collab-hub/admin dev
```

---

## Environment Variables

### Backend (`apps/backend/.env`)

| Variable                       | Description                                                   |
| ------------------------------ | ------------------------------------------------------------- |
| `PORT`                         | Server port (default: 3001)                                   |
| `NODE_ENV`                     | `development` / `production` / `test`                         |
| `SUPABASE_URL`                 | Supabase project URL                                          |
| `SUPABASE_ANON_KEY`            | Supabase anon/public key                                      |
| `SUPABASE_SERVICE_ROLE_KEY`    | Supabase service role key (**server-only — never commit**)    |
| `RAZORPAY_KEY_ID`              | Razorpay key id                                               |
| `RAZORPAY_KEY_SECRET`          | Razorpay key secret                                           |
| `RAZORPAY_WEBHOOK_SECRET`      | Razorpay webhook signing secret (for HMAC verification)       |
| `RAZORPAYX_ACCOUNT_NUMBER`     | RazorpayX business account number for payouts                 |
| `RAZORPAY_PLAN_STARTER`        | Razorpay plan id — Brand Starter (₹2,999)                     |
| `RAZORPAY_PLAN_GROWTH`         | Razorpay plan id — Brand Growth (₹5,999)                      |
| `RAZORPAY_PLAN_AGENCY`         | Razorpay plan id — Brand Agency (₹9,999)                      |
| `RAZORPAY_PLAN_INFLUENCER_PRO` | Razorpay plan id — Influencer Pro (₹499)                      |
| `OPENAI_API_KEY`               | OpenAI API key                                                |
| `OPENAI_MODEL`                 | AI model (default `gpt-3.5-turbo`)                            |
| `REDIS_URL`                    | Upstash Redis URL (BullMQ + caching)                          |
| `RESEND_API_KEY`               | Resend API key for transactional email                        |
| `SENTRY_DSN`                   | Sentry DSN for backend error tracking                         |
| `CORS_ORIGIN`                  | Allowed CORS origin                                           |
| `DISCORD_WEBHOOK_URL`          | Optional — operational alerts                                 |

### Mobile (`apps/mobile/.env`)

| Variable                          | Description                                |
| --------------------------------- | ------------------------------------------ |
| `EXPO_PUBLIC_SUPABASE_URL`        | Supabase project URL                       |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`   | Supabase anon key (never service role)     |
| `EXPO_PUBLIC_API_BASE_URL`        | Backend URL (e.g. `http://localhost:3001/api/v1`) |
| `EXPO_PUBLIC_RAZORPAY_KEY_ID`     | Razorpay public key id (client checkout)   |
| `EXPO_PUBLIC_SENTRY_DSN`          | Sentry DSN for mobile                      |

---

## Database

PostgreSQL with **18 migrations** applied in order. Key tables:

```
auth.users        (Supabase managed)
    ↓ 1:1
profiles          (role: influencer | brand | admin)
    ↓ 1:1
influencer_profiles | brand_profiles    (role-specific data + ai_embedding vector(1536))
    ↓ 1:many
campaigns         (brand_id FK, state machine, ai_embedding vector(1536))
    ↓ 1:many
applications      (UNIQUE on campaign_id+influencer_id, ai_match_score persisted)
    ↓ 1:1
contracts         (dual-signature: brand_signed_at + influencer_signed_at)
    ↓ 1:many
payments          (escrow_hold | platform_fee | influencer_payout | refund)
```

**Extensions used:** `pgvector` (AI matching), `pg_trgm` (fuzzy text search), `unaccent` (search normalisation), `pgcrypto`, `uuid-ossp`.

**Row-Level Security** is enabled on every table (migration `012_rls_policies.sql`) — even if the API has a bug, the database refuses unauthorised rows. The service role bypasses RLS and lives only on the backend.

Patterns used throughout:
- **Soft delete** (`deleted_at TIMESTAMPTZ`) on every table
- **Auto-update trigger** for `updated_at`
- **Denormalised counters** (e.g., `campaigns.applications_count`) maintained by triggers
- **Postgres enums** for state machines (`campaign_status`, `contract_status`, `payment_status`)

---

## Payments & Escrow Flow

Money never moves between brand and influencer directly. **Brand → us (escrow) → influencer.**

```
1. Brand signs contract                       → DB: contracts.brand_signed_at
2. Influencer signs contract                  → DB: contracts.influencer_signed_at  → status = signed
3. Brand funds contract                       → Razorpay Order created
4. Brand pays in app                          → Razorpay Checkout (native SDK)
5. Razorpay → POST /webhooks/razorpay          → HMAC verified → payment.status = held
6. Influencer delivers milestone              → Brand approves in app
7. Backend triggers RazorpayX payout          → Influencer's UPI/bank
8. Razorpay confirms payout                   → payment.status = released
```

**Safeguards:**
- **HMAC signature verification** on every webhook (forged webhooks rejected)
- **Idempotency** by `razorpay_payment_id` (replays don't double-credit)
- **Stuck-escrow watchdog** — daily cron flags `held > 30 days`, pings Discord
- **Audit trail** — `ON DELETE SET NULL` on payment FKs so financial history survives

---

## Security

Defense in depth — multiple walls, each independently sufficient.

| Threat                  | Defense                                                                  |
| ----------------------- | ------------------------------------------------------------------------ |
| Forged JWT              | Supabase verifies signature (`getUser(token)`), not just base64 decode  |
| Forged webhooks         | Razorpay HMAC signature check before processing                         |
| Brute force             | Rate limits: 100/min IP, 200/min user, 20/15min auth, 10/hour OTP       |
| Cross-origin            | CORS whitelist of known origins                                         |
| SQL injection           | Supabase JS uses parameterised queries; Zod validates all inputs        |
| Service role leak       | Service role key only in backend env; mobile uses anon key              |
| IDOR / row leakage      | Postgres Row-Level Security on every table                              |
| Email enumeration       | Forgot-password always returns success                                  |
| Jailbroken devices      | `react-native-jail-monkey` warns and limits sensitive actions           |
| Stale sessions          | 30-day inactivity logout                                                |
| Sensitive UI            | Biometric prompt (Face ID / Touch ID) before payment / payout           |
| Secrets in logs         | Winston sanitises email/phone before write                              |

**Headers:** Helmet on Express. **TLS:** terminated at Render / Vercel / Cloudflare — never plaintext.

---

## Available Scripts

Run from the monorepo root:

| Script                       | What it does                                       |
| ---------------------------- | -------------------------------------------------- |
| `pnpm dev:mobile`            | Start Expo dev server                              |
| `pnpm dev:backend`           | Start backend with hot reload (`tsx watch`)        |
| `pnpm build:types`           | Build shared-types package                         |
| `pnpm build:backend`         | Build backend for production                       |
| `pnpm build:mobile`          | Build mobile (Expo export)                         |
| `pnpm lint`                  | Lint all workspaces                                |
| `pnpm lint:fix`              | Auto-fix lint issues                               |
| `pnpm format`                | Format all files with Prettier                     |
| `pnpm format:check`          | Check formatting without writing                   |
| `pnpm typecheck`             | TypeScript type checking in all workspaces         |
| `pnpm generate-types`        | Generate Supabase TypeScript types                 |
| `pnpm clean`                 | Remove all build artifacts and `node_modules`      |

---

## Deployment

| Surface  | Target                                    | Trigger                                                         |
| -------- | ----------------------------------------- | --------------------------------------------------------------- |
| Backend  | Render (Singapore) — `render.yaml`        | Push to `main` touching `apps/backend/**`                       |
| Admin    | Vercel (`admin.collabhub.in`)             | Push to `main` touching `apps/admin/**`                         |
| Mobile   | EAS Build — Android APK (preview) / AAB   | Push = preview; GitHub Release = production + Play Store submit |
| Landing  | GitHub Pages (`collabhub.in`)             | Push touching `collabhub-landing.html`                          |
| Database | Supabase managed Postgres                 | Migrations applied via `supabase` CLI                           |

Path filtering in GitHub Actions means a backend change doesn't waste CI minutes rebuilding the mobile app.

---

## Testing

| Layer        | Framework             | Coverage                                       |
| ------------ | --------------------- | ---------------------------------------------- |
| Backend unit | Jest                  | 80% global, **100% on `payment.service.ts`**   |
| Backend e2e  | Jest + supertest      | Auth flow, campaign flow, subscription flow    |
| Mobile unit  | Jest + RTL            | Component snapshots                            |
| Mobile e2e   | Detox                 | Critical flows on Android emulator             |

```bash
pnpm --filter @collab-hub/backend test
pnpm --filter @collab-hub/mobile test
pnpm --filter @collab-hub/mobile test:e2e
```

---

## Contributing

1. Create a feature branch from `main`
2. Follow existing code patterns; type everything strictly (no new `any`s)
3. Run `pnpm lint && pnpm typecheck` before committing
4. Commit messages follow imperative form (`add`, `fix`, `chore:`)
5. Open a pull request with a clear summary and test plan

---

## License

Proprietary — All rights reserved.

---

## Acknowledgements

Built on the shoulders of giants: Supabase, Expo, Vercel, Render, Upstash, OpenAI, Razorpay, and the open-source community behind `pgvector`, `BullMQ`, `Zustand`, `React Query`, and `NativeWind`.
