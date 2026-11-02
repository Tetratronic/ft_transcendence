# Run the app locally without Docker. Needs Node, pnpm and a running PostgreSQL.
#   make dev   -> install, migrate/seed the DB, run API (:3001) and web (:3000)

-include .env

POSTGRES_USER     ?= transcendence
POSTGRES_PASSWORD ?= transcendence
POSTGRES_DB       ?= transcendence
POSTGRES_PORT     ?= 5432

export DATABASE_URL        ?= postgresql://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@localhost:$(POSTGRES_PORT)/$(POSTGRES_DB)?schema=public
export BETTER_AUTH_SECRET
export SMTP_URL
export MAIL_FROM
export GITHUB_CLIENT_ID    ?= local
export GITHUB_CLIENT_SECRET ?= local
export BETTER_AUTH_URL     ?= http://localhost:3001/auth
export WEB_ORIGIN          ?= http://localhost:3000
export NEXT_PUBLIC_API_URL ?= http://localhost:3001

.PHONY: dev install db mail api web clean

dev: install db mail
	$(MAKE) -j2 api web

install:
	pnpm install

db:
	pnpm --dir apps/api exec prisma generate
	pnpm --dir apps/api exec prisma migrate deploy
	pnpm --dir apps/api run db:seed

mail:
	docker compose -f compose.mail.yaml up -d

api:
	pnpm --dir apps/api run start:dev

web:
	pnpm --dir apps/web run dev

clean:
	pnpm run clean
