# syntax=docker/dockerfile:1
# NestJS API — built from the repository root (see compose.yaml: context: .)
FROM node:24-bookworm-slim

# OpenSSL is required by the Prisma query engine
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Same pnpm version as package.json#devEngines
RUN npm install -g pnpm@12.15.0

WORKDIR /app

# Workspace manifests first so the dependency layer is cached
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    HUSKY=0 pnpm install --frozen-lockfile

COPY apps/api apps/api

WORKDIR /app/apps/api
RUN pnpm exec prisma generate && pnpm run build \
 && mkdir -p /app/apps/api/uploads \
 && chown -R node:node /app

USER node
ENV NODE_ENV=production
EXPOSE 3001

# Apply schema migrations and idempotent application data, never demo accounts.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm run db:seed && exec node dist/src/main.js"]
