#!/bin/bash
set -e
echo "🚀 Starting CollabHub Production Deployment Pipeline..."

# 1. Token verification
if [ -z "$RENDER_DEPLOY_HOOK_URL" ]; then echo "⚠️  RENDER_DEPLOY_HOOK_URL not set — backend won't be triggered"; fi
if [ -z "$VERCEL_TOKEN" ];           then echo "⚠️  VERCEL_TOKEN not set"; fi
if [ -z "$DISCORD_WEBHOOK_URL" ];    then echo "⚠️  DISCORD_WEBHOOK_URL not set — no Discord notifications"; fi

# 2. Type-check
echo "🔍 Running strict workspace TS check..."
pnpm typecheck

# 3. Git push — triggers GitHub Actions which handles Render + Vercel
git add .
git commit -m "Auto-deploy: Production push $(date)" || echo "ℹ️  No changes to commit"
git push origin main

echo "⏳ GitHub Actions triggered. CI/CD will deploy to:"
echo "   ✅ Backend  → api.collabhub.in  (Render free web service)"
echo "   ✅ Admin    → admin.collabhub.in (Vercel hobby plan)"
echo "   ✅ Landing  → collabhub.in       (GitHub Pages)"

# 4. Optionally trigger Render deploy hook directly (fires in parallel with Actions)
if [ -n "$RENDER_DEPLOY_HOOK_URL" ]; then
  echo "🔔 Pinging Render deploy hook directly..."
  curl -s -X POST "$RENDER_DEPLOY_HOOK_URL" > /dev/null && echo "   ✅ Render hook fired."
fi

# 5. Discord notification
if [ -n "$DISCORD_WEBHOOK_URL" ]; then
  curl -s -H "Content-Type: application/json" \
    -d '{"content": "🟢 CollabHub push to main completed! Render + Vercel builds in progress."}' \
    "$DISCORD_WEBHOOK_URL" > /dev/null
fi

echo ""
echo "🎉 Done! Monitor deployments:"
echo "   Render logs → https://dashboard.render.com"
echo "   Vercel logs → https://vercel.com/dashboard"
echo "   Actions     → https://github.com/Daksh840/collabhub/actions"
echo "   Uptime      → https://uptimerobot.com/dashboard"
