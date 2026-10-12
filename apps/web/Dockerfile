# syntax=docker/dockerfile:1
# Next.js frontend — built from the repository root (see compose.yaml: context: .)
FROM node:22-bookworm-slim

RUN npm install -g pnpm@11.18.0

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# TODO: switch to --frozen-lockfile once pnpm-lock.yaml is regenerated and committed
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --no-frozen-lockfile \
      --fetch-timeout=600000 --fetch-retries=10 --fetch-retry-mintimeout=5000 --network-concurrency=4

COPY apps/web apps/web

# NEXT_PUBLIC_* values are inlined into the client bundle at build time
ARG NEXT_PUBLIC_API_URL=https://localhost:8443/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /app/apps/web
RUN pnpm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["pnpm", "exec", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
