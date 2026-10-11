# syntax=docker/dockerfile:1
# NestJS API — built from the repository root (see compose.yaml: context: .)
FROM node:22-bookworm-slim

# OpenSSL is required by the Prisma query engine
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Same pnpm version as package.json#devEngines
RUN npm install -g pnpm@11.18.0

WORKDIR /app

# Workspace manifests first so the dependency layer is cached
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# TODO: switch to --frozen-lockfile once pnpm-lock.yaml is regenerated and committed
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --no-frozen-lockfile \
      --fetch-timeout=600000 --fetch-retries=10 --fetch-retry-mintimeout=5000 --network-concurrency=4

COPY apps/api apps/api

WORKDIR /app/apps/api
RUN pnpm exec prisma generate && pnpm run build

ENV NODE_ENV=production
EXPOSE 3001

# Apply pending migrations, then start the server
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/main"]
