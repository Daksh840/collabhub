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
