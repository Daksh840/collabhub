# CollabHub 🚀

> AI-powered micro-influencer marketplace connecting brands with creators on Instagram & TikTok.

CollabHub enables brands and agencies to discover, connect with, and manage campaigns with micro-influencers (1K–500K followers). Powered by AI-driven matching, real-time messaging, escrow payments, and comprehensive analytics.

---

## ✨ Features

- **AI Influencer Matching** — GPT-4o-powered scoring to match the right creators to campaigns
- **Campaign Management** — Create, manage, and track influencer marketing campaigns
- **Real-time Chat** — In-app messaging powered by Supabase Realtime
- **Escrow Payments** — Secure milestone-based payments via Stripe Connect
- **Media Kit Generation** — AI-generated professional media kits for influencers
- **Push Notifications** — Real-time alerts via Expo Notifications + OneSignal
- **Analytics Dashboard** — Campaign performance tracking with Mixpanel

---

## 🏗 Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native + Expo SDK 51 |
| Navigation | Expo Router (file-based) |
| State | Zustand + React Query v5 |
| Styling | NativeWind v4 (Tailwind CSS) |
| Backend | Node.js + Express.js + TypeScript |
| Database | PostgreSQL (Supabase) |
| Auth | Supabase Auth (Email/OTP + Google) |
| Real-time | Supabase Realtime |
| Storage | Supabase Storage |
| AI | OpenAI GPT-4o |
| Payments | Stripe + Stripe Connect |
| Push | Expo Notifications + OneSignal |
| Analytics | Mixpanel |

---

## 📁 Project Structure

```
collab-hub/
├── apps/
│   ├── mobile/                    # Expo React Native app
│   │   ├── app/                   # Expo Router screens
│   │   │   ├── (auth)/            # Auth stack (login, register)
│   │   │   ├── (tabs)/            # Tab navigator (home, explore, campaigns, messages, profile)
│   │   │   └── _layout.tsx        # Root layout with providers
│   │   ├── assets/                # App icons & splash screens
│   │   ├── app.json               # Expo config
│   │   ├── tailwind.config.js     # NativeWind config
│   │   ├── metro.config.js        # Metro bundler config
│   │   └── babel.config.js        # Babel config
│   │
│   └── backend/                   # Express.js API server
│       └── src/
│           ├── config/            # Service configs (Supabase, Stripe, OpenAI)
│           ├── controllers/       # Route handlers
│           ├── middleware/        # Auth, error handling, validation, rate limiting
│           ├── routes/            # API route definitions
│           ├── services/          # Business logic layer
│           ├── utils/             # Helpers, logger, constants
│           └── index.ts           # Server entry point
│
├── packages/
│   ├── shared-types/              # TypeScript interfaces shared by both apps
│   │   └── src/                   # User, Influencer, Brand, Campaign, etc.
│   └── ui-components/             # Reusable React Native components
│       └── src/                   # Button, Input, Card, Avatar, Badge
│
├── supabase/
│   ├── migrations/                # SQL migration files
│   └── seed/                      # Development seed data
│
├── docs/
│   ├── api.md                     # API endpoint documentation
│   └── architecture.md            # System architecture overview
│
├── pnpm-workspace.yaml            # Workspace configuration
├── tsconfig.base.json             # Shared TypeScript config
├── .eslintrc.js                   # ESLint config
├── .prettierrc                    # Prettier config
├── .gitignore                     # Git ignore rules
└── package.json                   # Root package.json with workspace scripts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.0.0
- **pnpm** >= 8.0.0 (`npm install -g pnpm`)
- **Expo CLI** (`npm install -g expo-cli`)
- A **Supabase** project ([supabase.com](https://supabase.com))
- A **Stripe** account ([stripe.com](https://stripe.com))
- An **OpenAI** API key ([platform.openai.com](https://platform.openai.com))

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/collab-hub.git
cd collab-hub

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp apps/backend/.env.example apps/backend/.env
cp apps/mobile/.env.example apps/mobile/.env
# Fill in the values in both .env files

# 4. Build shared packages
pnpm build:types

# 5. Start the backend
pnpm dev:backend

# 6. Start the mobile app (in a new terminal)
pnpm dev:mobile
```

---

## 🔐 Environment Variables

### Backend (`apps/backend/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3001) |
| `NODE_ENV` | Environment (development / production / test) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-only) |
| `STRIPE_SECRET_KEY` | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `STRIPE_CONNECT_CLIENT_ID` | Stripe Connect platform client ID |
| `OPENAI_API_KEY` | OpenAI API key for GPT-4o |
| `OPENAI_MODEL` | AI model name (default: gpt-4o) |
| `ONESIGNAL_APP_ID` | OneSignal app ID |
| `ONESIGNAL_API_KEY` | OneSignal REST API key |
| `MIXPANEL_TOKEN` | Mixpanel project token |
| `CORS_ORIGIN` | Allowed CORS origin |

### Mobile (`apps/mobile/.env`)

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `EXPO_PUBLIC_API_BASE_URL` | Backend API URL |
| `EXPO_PUBLIC_ONESIGNAL_APP_ID` | OneSignal app ID |
| `EXPO_PUBLIC_MIXPANEL_TOKEN` | Mixpanel token |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |

---

## 📜 Available Scripts

Run from the monorepo root:

| Script | Description |
|--------|-------------|
| `pnpm dev:mobile` | Start Expo dev server |
| `pnpm dev:backend` | Start backend with hot reload |
| `pnpm build:types` | Build shared-types package |
| `pnpm build:backend` | Build backend for production |
| `pnpm lint` | Lint all workspaces |
| `pnpm lint:fix` | Auto-fix lint issues |
| `pnpm format` | Format all files with Prettier |
| `pnpm format:check` | Check formatting |
| `pnpm typecheck` | TypeScript type checking in all workspaces |
| `pnpm clean` | Remove all build artifacts and node_modules |

---

## 🤝 Contributing

1. Create a feature branch from `main`
2. Follow the existing code patterns and type everything strictly
3. Run `pnpm lint && pnpm typecheck` before committing
4. Submit a pull request with a clear description

---

## 📄 License

Proprietary — All rights reserved.
