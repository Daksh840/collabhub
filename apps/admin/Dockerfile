FROM node:20-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
# Copy the entire monorepo
COPY . .
RUN pnpm install --frozen-lockfile

# Build Next.js application
RUN pnpm --filter @collab-hub/admin build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

# Re-copy pruned structure
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/admin ./apps/admin

WORKDIR /app/apps/admin
EXPOSE 3000

CMD ["node_modules/.bin/next", "start"]
