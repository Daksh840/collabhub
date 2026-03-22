# CollabHub — Launch Checklist

> Complete each item before going live. Check off items as they're verified.

## 🔧 Infrastructure & Configuration

- [ ] All environment variables set in production (Railway)
- [ ] Domain DNS configured (`api.collabhub.in`, `admin.collabhub.in`)
- [ ] SSL certificates active (auto via Railway + Vercel)
- [ ] Redis provisioned (Upstash — free tier)
- [ ] Supabase Pro plan activated ($25/mo)
- [ ] Supabase Point-in-Time Recovery enabled
- [ ] Supabase PgBouncer connection pooling enabled

## 🔒 Security & Compliance

- [ ] Supabase RLS policies tested on all tables
- [ ] Stripe webhooks registered and tested (checkout, payment_intent, connect)
- [ ] Rate limiting tested (100 req/min/IP)
- [ ] CORS whitelist configured for production domains only
- [ ] Helmet security headers verified via `securityheaders.com`
- [ ] Privacy Policy URL live (`https://collabhub.in/privacy`)
- [ ] Terms of Service URL live (`https://collabhub.in/terms`)

## 💳 Payments

- [ ] Stripe live mode activated (not test mode)
- [ ] Stripe Connect onboarding flow tested end-to-end
- [ ] Escrow → Release → Payout flow tested with real ₹1 transaction
- [ ] Subscription plans created in Stripe Dashboard (Starter, Growth, Agency, Pro)
- [ ] Webhook signature verification working in production

## 📱 Mobile App

- [ ] Push notification certificates valid for 1 year (APNs + FCM)
- [ ] Apple App Store listing complete + screenshots uploaded
- [ ] Google Play listing complete + screenshots uploaded
- [ ] App Store review submitted (allow 2-7 days)
- [ ] Play Store review submitted (allow 1-3 days)
- [ ] EAS production build tested on physical devices (iOS + Android)
- [ ] OTA Updates channel configured (`production`)
- [ ] Deep linking scheme verified (`collabhub://`)

## 📊 Monitoring & Alerting

- [ ] Sentry DSN configured for all apps (backend, mobile, admin)
- [ ] Sentry alert rules: new error type, error rate spike, payment failures
- [ ] Better Uptime monitoring `api.collabhub.in/health` every 1 minute
- [ ] Better Uptime alerts via Slack + email
- [ ] `/health` endpoint returns `{ status: "ok", db: "connected", redis: "connected" }`

## 🧪 Testing & Quality

- [ ] Backend Jest tests passing (80%+ coverage on services)
- [ ] Payment logic at 100% test coverage
- [ ] Load tested: 100 concurrent users (k6 script)
- [ ] All critical user flows manually tested on staging

## 🚀 Pre-Launch

- [ ] All admin accounts created
- [ ] Seed influencer profiles (minimum 50 before brand launch)
- [ ] Beta test with 5 brands + 20 influencers
- [ ] OTA update pushed with any last-minute fixes
- [ ] CI/CD pipelines verified (backend, mobile, admin all green)
- [ ] Database migrations applied to production
- [ ] Backup verified: can restore from Point-in-Time Recovery

## 📋 Post-Launch (Day 1)

- [ ] Monitor Sentry for new errors
- [ ] Monitor uptime dashboard
- [ ] Verify first real user signup works end-to-end
- [ ] Verify first real payment processes correctly
- [ ] Enable analytics tracking (Mixpanel events firing)
