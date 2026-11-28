# Run the app locally without Docker. Needs Node, pnpm and a running PostgreSQL.
#   make dev   -> install, migrate/seed the DB, run API (:3001) and web (:3000)

.DEFAULT_GOAL := help

-include .env

POSTGRES_USER     ?= transcendence
POSTGRES_PASSWORD ?= transcendence
POSTGRES_DB       ?= transcendence
POSTGRES_PORT     ?= 5432

export DATABASE_URL        ?= postgresql://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@localhost:$(POSTGRES_PORT)/$(POSTGRES_DB)?schema=public
# These are development-only defaults; Compose requires real secrets.
export NODE_ENV             := production
export JWT_ACCESS_SECRET         := $(or $(JWT_ACCESS_SECRET),dev-access-secret)
export JWT_REFRESH_SECRET        := $(or $(JWT_REFRESH_SECRET),dev-refresh-secret)
export TWO_FACTOR_ENCRYPTION_KEY := $(or $(TWO_FACTOR_ENCRYPTION_KEY),AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=)
export GITHUB_CLIENT_ID     := $(or $(GITHUB_CLIENT_ID),local)
export GITHUB_CLIENT_SECRET := $(or $(GITHUB_CLIENT_SECRET),local)
export GITHUB_CALLBACK_URL  := http://localhost:3001/auth/github/callback
export WEB_ORIGIN           := http://localhost:3000
export FRONTEND_URL         := http://localhost:3000
export NEXT_PUBLIC_API_URL  := http://localhost:3001
export API_INTERNAL_URL     := http://localhost:3001
# export SMTP_HOST            := $(or $(SMTP_HOST),127.0.0.1)
# export SMTP_PORT            ?= $(1025
# export SMTP_FROM            ?= Transcendence <noreply@example.com>
# export SMTP_REQUIRE_TLS     ?= false
# export SMTP_SECURE          ?= false
# export SMTP_USER SMTP_PASSWORD

.PHONY: help dev install db demo api web test build clean

up: db 
	docker compose up --build

help:
	@printf '%s\n' 'make dev   - install, migrate, seed categories, start API and web' 'make db    - apply migrations and seed categories (no demo accounts)' 'make demo  - explicitly seed/reset local demo accounts and roles' 'make test  - run infrastructure, API, SQL migration and web tests' 'make build - build both apps' 'make clean - remove build output'

dev: install
	$(MAKE) db
	$(MAKE) -j2 api web

install:
	pnpm install --no-frozen-lockfile

db:
	pnpm --dir apps/api exec prisma generate
	pnpm --dir apps/api exec prisma migrate deploy
	pnpm --dir apps/api run db:seed

demo:
	SEED_DEMO_USERS=true pnpm --dir apps/api run db:seed

api:
	pnpm --dir apps/api run start:dev

web:
	pnpm --dir apps/web run dev

test:
	pnpm run test

build:
	pnpm run build

clean:
	pnpm run clean
