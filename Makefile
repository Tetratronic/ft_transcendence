# Run the app locally without Docker. Needs Node, pnpm and a running PostgreSQL.
#   make dev   -> install, migrate/seed the DB, run API (:3001) and web (:3000)

-include .env

POSTGRES_USER     ?= transcendence
POSTGRES_PASSWORD ?= transcendence
POSTGRES_DB       ?= transcendence
POSTGRES_PORT     ?= 5432

export DATABASE_URL        ?= postgresql://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@localhost:$(POSTGRES_PORT)/$(POSTGRES_DB)?schema=public
export JWT_ACCESS_SECRET   ?= dev-access-secret
export JWT_REFRESH_SECRET  ?= dev-refresh-secret
export GITHUB_CLIENT_ID    ?= local
export GITHUB_CLIENT_SECRET ?= local
export GITHUB_CALLBACK_URL ?= http://localhost:3001/auth/github/callback
export WEB_ORIGIN          ?= http://localhost:3000
export NEXT_PUBLIC_API_URL ?= http://localhost:3001

.PHONY: dev install db api web clean

dev: install db
	$(MAKE) -j2 api web

install:
	pnpm install

db:
	pnpm --dir apps/api exec prisma generate
	pnpm --dir apps/api exec prisma migrate deploy
	pnpm --dir apps/api run db:seed

api:
	pnpm --dir apps/api run start:dev

web:
	pnpm --dir apps/web run dev

clean:
	pnpm run clean
