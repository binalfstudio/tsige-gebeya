# =============================================================
# Production Dockerfile for Ethiopian Marketplace Backend API
# =============================================================

# Stage 1: Build & Prune
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm and system build dependencies
RUN corepack enable && corepack prepare pnpm@8.15.0 --activate
RUN apk add --no-cache libc6-compat openssl

# Copy monorepo root configs
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY apps/api/ ./apps/api/

# Install dependencies across packages
RUN pnpm install --frozen-lockfile

# Generate Prisma Client & Build TypeScript
WORKDIR /app/apps/api
RUN npx prisma generate
RUN pnpm build

# Stage 2: Production Runner
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

RUN corepack enable && corepack prepare pnpm@8.15.0 --activate
RUN apk add --no-cache libc6-compat openssl curl

# Create non-root user
USER node

# Copy built application & node_modules
COPY --chown=node:node --from=builder /app/package.json ./package.json
COPY --chown=node:node --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/packages ./packages
COPY --chown=node:node --from=builder /app/apps/api ./apps/api

WORKDIR /app/apps/api

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4000/api/v1/health || exit 1

CMD ["node", "start-prod.js"]
