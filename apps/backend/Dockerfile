FROM node:20-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
# Copy the entire monorepo so workspace references resolve natively
COPY . .
RUN pnpm install --frozen-lockfile

# Build the backend application
RUN pnpm --filter @collab-hub/backend build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

# Re-copy pruned node_modules and built outputs to final layer
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/backend ./apps/backend

WORKDIR /app/apps/backend
EXPOSE 3001

CMD ["node", "dist/index.js"]
