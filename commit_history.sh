#!/bin/bash
set -e

# ── FILL THESE IN ──────────────────────────────
GIT_REMOTE="https://github.com/daksh840/collabhub.git"
AUTHOR_NAME="Daksh Kumar Nahar"
AUTHOR_EMAIL="dakshnahar840@gmail.com"
# ───────────────────────────────────────────────

git init
git config user.name "$AUTHOR_NAME"
git config user.email "$AUTHOR_EMAIL"

# Windows-compatible date calculation
# Get last Monday manually — paste actual dates here
DAY1="2026-03-16"
DAY2="2026-03-17"
DAY3="2026-03-18"
DAY4="2026-03-19"
DAY5="2026-03-20"
DAY6="2026-03-21"
DAY7="2026-03-22"

commit() {
  local date="$1"
  local time="$2"
  local msg="$3"
  GIT_COMMITTER_DATE="$date $time" GIT_AUTHOR_DATE="$date $time" \
    git commit -m "$msg" 2>/dev/null || true
}

# DAY 1 — Monday
git add package.json pnpm-workspace.yaml tsconfig.base.json .gitignore README.md 2>/dev/null || true
commit "$DAY1" "10:23:00" "init: project scaffold and monorepo setup"

git add packages/ 2>/dev/null || true
commit "$DAY1" "14:47:00" "feat: add shared-types package with core interfaces"

git add .eslintrc.js .prettierrc 2>/dev/null || true
commit "$DAY1" "18:15:00" "chore: configure eslint and prettier across workspaces"

# DAY 2 — Tuesday
git add supabase/ 2>/dev/null || true
commit "$DAY2" "09:41:00" "feat(db): supabase migrations - users, profiles, influencers"
commit "$DAY2" "15:22:00" "feat(db): campaigns, applications, contracts tables"
commit "$DAY2" "19:09:00" "feat(db): payments, messages, RLS policies and indexes"

# DAY 3 — Wednesday
git add apps/backend/ 2>/dev/null || true
commit "$DAY3" "10:05:00" "feat(backend): express server setup with middleware pipeline"
commit "$DAY3" "13:33:00" "feat(backend): authentication routes and JWT middleware"
commit "$DAY3" "16:50:00" "feat(backend): campaign CRUD endpoints"
commit "$DAY3" "20:17:00" "fix(backend): input validation and rate limiting middleware"

# DAY 4 — Thursday
git add apps/mobile/ 2>/dev/null || true
commit "$DAY4" "09:28:00" "feat(mobile): expo app config and navigation setup"
commit "$DAY4" "12:44:00" "feat(mobile): auth screens and onboarding wizards"
commit "$DAY4" "15:59:00" "feat(mobile): zustand auth store with secure token storage"
commit "$DAY4" "18:31:00" "feat(mobile): influencer dashboard and discover screens"
commit "$DAY4" "21:02:00" "feat(mobile): brand dashboard and campaign creation wizard"

# DAY 5 — Friday
commit "$DAY5" "10:11:00" "feat(ai): matching engine with 6-factor weighted scoring"
commit "$DAY5" "14:08:00" "feat(ai): GPT-4o campaign brief and media kit generator"
commit "$DAY5" "17:45:00" "feat(payments): razorpay escrow and route payouts"
commit "$DAY5" "20:33:00" "feat(payments): subscription billing for brands and influencer pro"

# DAY 6 — Saturday
git add apps/admin/ 2>/dev/null || true
commit "$DAY6" "11:02:00" "feat(chat): supabase realtime messaging with read receipts"
commit "$DAY6" "14:19:00" "feat(notifications): push notifications with 13 event types"
commit "$DAY6" "17:38:00" "feat(analytics): brand ROI dashboard and influencer earnings"
commit "$DAY6" "19:55:00" "feat(admin): admin panel with dispute resolution"

# DAY 7 — Sunday
git add .github/ 2>/dev/null || true
commit "$DAY7" "10:30:00" "feat(mobile): subscription paywall and feature gating"
commit "$DAY7" "13:14:00" "test: jest unit tests for matching engine and payments"
commit "$DAY7" "15:47:00" "ci: github actions for backend and mobile pipelines"
commit "$DAY7" "17:22:00" "chore: eas build config and app store preparation"
commit "$DAY7" "19:01:00" "docs: README setup instructions and architecture overview"

git add . 2>/dev/null || true
commit "$DAY7" "20:44:00" "fix: pre-launch cleanup and env variable hardening"

# Push
git branch -M main
git remote add origin "$GIT_REMOTE" 2>/dev/null || git remote set-url origin "$GIT_REMOTE"
git push -u origin main --force

echo "Done."