# CollabHub — System Architecture

## Overview

CollabHub is an AI-powered micro-influencer marketplace that connects brands/agencies with creators (1K–500K followers) on Instagram and TikTok. The platform provides AI-driven matching, campaign management, in-app messaging, escrow payments, and analytics.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Mobile App (Expo / React Native)          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │
│  │ Expo     │ │NativeWind│ │ Zustand  │ │ React Query   │  │
│  │ Router   │ │ (TW CSS) │ │ (State)  │ │ (Server State)│  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────────┘  │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend API (Express.js + TypeScript)     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │
│  │ Routes   │ │Controllers│ │Services  │ │ Middleware    │  │
│  │          │→│          │→│          │ │ (Auth, Rate   │  │
│  │          │ │          │ │          │ │  Limit, Zod)  │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────────┘  │
└───────┬──────────────┬──────────────┬───────────────────────┘
        │              │              │
        ▼              ▼              ▼
┌──────────────┐ ┌───────────┐ ┌──────────────┐
│  Supabase    │ │  Stripe   │ │  OpenAI      │
│  ┌────────┐  │ │  Connect  │ │  GPT-4o      │
│  │Postgres│  │ │  Payments │ │  AI Matching  │
│  │  Auth  │  │ │  Escrow   │ │  Media Kits  │
│  │Realtime│  │ └───────────┘ └──────────────┘
│  │Storage │  │
│  └────────┘  │
└──────────────┘
        │
        ▼
┌──────────────────────────────────┐
│  External Services               │
│  ┌──────────┐ ┌───────────────┐  │
│  │ OneSignal│ │   Mixpanel    │  │
│  │  Push    │ │   Analytics   │  │
│  └──────────┘ └───────────────┘  │
└──────────────────────────────────┘
```

## Tech Stack

| Layer              | Technology                        | Purpose                                      |
|--------------------|-----------------------------------|----------------------------------------------|
| **Frontend**       | React Native + Expo SDK 51        | Cross-platform mobile app (iOS + Android)    |
| **Navigation**     | Expo Router                       | File-based routing with deep linking         |
| **State**          | Zustand + React Query v5          | Client + server state management             |
| **Styling**        | NativeWind v4 (Tailwind CSS)      | Utility-first styling for React Native       |
| **Backend**        | Node.js + Express.js + TypeScript | RESTful API server                           |
| **Database**       | PostgreSQL (Supabase)             | Primary data store with Row Level Security   |
| **Auth**           | Supabase Auth                     | Email/OTP + Google OAuth authentication      |
| **Real-time**      | Supabase Realtime                 | WebSocket-based chat and notifications       |
| **File Storage**   | Supabase Storage                  | Media uploads (images, documents)            |
| **AI**             | OpenAI GPT-4o                     | Influencer matching + media kit generation   |
| **Payments**       | Stripe + Stripe Connect           | Subscriptions, escrow, influencer payouts    |
| **Push**           | Expo Notifications + OneSignal    | Mobile push notifications                    |
| **Analytics**      | Mixpanel                          | Product analytics and event tracking         |

## Data Flow

### Campaign → Match → Contract → Payment

1. **Brand creates campaign** → stored in Supabase PostgreSQL
2. **AI matches influencers** → OpenAI scores influencer–campaign fit (0–100)
3. **Influencer applies** → application with proposed rate
4. **Brand accepts** → contract created with milestones
5. **Brand funds escrow** → Stripe PaymentIntent → held in escrow
6. **Influencer delivers** → uploads content → brand reviews
7. **Brand approves milestone** → escrow released → Stripe payout to influencer's Connect account

### Real-time Messaging

1. Client sends message → Express API → stored in Supabase PostgreSQL
2. Supabase Realtime broadcasts INSERT event to all conversation participants
3. Mobile app receives event via WebSocket subscription → updates UI
4. Push notification sent via OneSignal to offline participants

## Database Architecture (ERD)

The PostgreSQL database is organized around unified authentication with role-based extensions.

### Core Entities
- **`auth.users`**: Supabase managed authentication (email/password, OAuth).
- **`profiles`**: Application-level base user representation (1:1 with auth.users). Includes `id`, `role` (influencer, brand, admin), `full_name`, `avatar_url`.
- **`influencer_profiles`**: Extended profile for creators (1:1 with profiles). Contains social metrics, demographics, `price_per_post`, and `ai_embedding` vector for matching.
- **`brand_profiles`**: Extended profile for companies (1:1 with profiles). Contains `company_name`, `stripe_customer_id`, and subscription tier.

### Campaign Lifecycle
- **`campaigns`**: Created by Brands (1:N from brand_profiles). Defines requirements, budget, deliverables, and dates.
- **`applications`**: Connects Influencers to Campaigns (M:N mapping). Stores the pitch, proposed rate, and `ai_match_score`.
- **`contracts`**: Formalizes an accepted application (1:1 with applications). Stores `agreed_rate`, payment breakdown, deliverables checklist, and signature timestamps.

### Financials & Communication
- **`payments`**: Tracks escrow holds and payouts (1:N from contracts). Integrates Stripe Intents and Transfers.
- **`conversations` & `messages`**: Links an application to a chat thread.
- **`reviews`**: Post-contract 1-5 star ratings between brand and influencer.
- **`notifications`**: General alerts linking to app events.

### Relationships Summary
```
profiles -------(1:1)------- influencer_profiles
         -------(1:1)------- brand_profiles

brand_profiles  -----(1:N)---- campaigns
campaigns       -----(1:N)---- applications
influencer_prof -----(1:N)---- applications

applications    -----(1:1)---- contracts
applications    -----(1:1)---- conversations

contracts       -----(1:N)---- payments
contracts       -----(1:N)---- reviews
conversations   -----(1:N)---- messages
```

## Monorepo Structure

```
collab-hub/
├── apps/
│   ├── mobile/          → Expo React Native app
│   └── backend/         → Express API server
├── packages/
│   ├── shared-types/    → TypeScript interfaces (User, Campaign, etc.)
│   └── ui-components/   → Reusable React Native components
├── supabase/
│   ├── migrations/      → SQL migration files
│   └── seed/            → Development seed data
├── docs/                → API docs, architecture docs
├── pnpm-workspace.yaml  → Workspace configuration
└── tsconfig.base.json   → Shared TypeScript config
```

## Security

- **Authentication**: Supabase Auth with JWT tokens
- **Authorization**: Row Level Security (RLS) on all Supabase tables
- **API Security**: Helmet, CORS, rate limiting
- **Input Validation**: Zod schemas on all endpoints
- **Payment Security**: Stripe webhook signature verification
- **Environment**: Secrets in env vars, never committed to git
