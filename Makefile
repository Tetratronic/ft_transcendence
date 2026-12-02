# Run the app locally without Docker. Needs Node, pnpm and a running PostgreSQL.
#   make dev   -> install, migrate/seed the DB, run API (:3001) and web (:3000)

.DEFAULT_GOAL := help

-include .env

COMPOSE_FLAGS := $(if $(filter mailpit,$(strip $(SMTP_HOST))),--profile dev,)

ifeq ($(filter up,$(MAKECMDGOALS)),)
POSTGRES_USER     ?= transcendence
POSTGRES_DB       ?= transcendence
POSTGRES_PORT     ?= 5432

ifeq ($(strip $(DATABASE_URL)),)
ifneq ($(strip $(POSTGRES_PASSWORD)),)
DATABASE_URL := postgresql://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@localhost:$(POSTGRES_PORT)/$(POSTGRES_DB)?schema=public
endif
endif
export DATABASE_URL
export JWT_ACCESS_SECRET JWT_REFRESH_SECRET TWO_FACTOR_ENCRYPTION_KEY
export NODE_ENV             := development
export GITHUB_CLIENT_ID     := $(or $(GITHUB_CLIENT_ID),local)
export GITHUB_CLIENT_SECRET := $(or $(GITHUB_CLIENT_SECRET),local)
export GITHUB_CALLBACK_URL  := http://localhost:3001/auth/github/callback
export WEB_ORIGIN           := http://localhost:3000
export FRONTEND_URL         := http://localhost:3000
export NEXT_PUBLIC_API_URL  := http://localhost:3001
export API_INTERNAL_URL     := http://localhost:3001
export SMTP_HOST            := $(or $(LOCAL_SMTP_HOST),127.0.0.1)
export SMTP_PORT            ?= 1025
export SMTP_FROM            ?= Ring Zero <noreply@example.com>
export SMTP_REQUIRE_TLS     ?= false
export SMTP_SECURE          ?= false
endif

.PHONY: help up dev install db demo api web test build clean check-auth-env check-db-env

up:
	docker compose $(COMPOSE_FLAGS) up --build

help:
	@printf '%s\n' 'make up    - build and start the Docker Compose stack (enables mailpit when SMTP_HOST=mailpit)' 'make dev   - install, migrate, seed categories, start API and web' 'make db    - apply migrations and seed categories (no demo accounts)' 'make demo  - explicitly seed/reset local demo accounts' 'make test  - run infrastructure, API, SQL migration and web tests' 'make build - build both apps' 'make clean - remove build output'

dev: check-auth-env check-db-env
	$(MAKE) install
	$(MAKE) db
	$(MAKE) -j2 api web

check-auth-env:
	@for key in JWT_ACCESS_SECRET JWT_REFRESH_SECRET TWO_FACTOR_ENCRYPTION_KEY; do \
	  if [ -z "$$(printenv "$$key")" ]; then \
	    printf 'Set %s in .env before starting the API.\n' "$$key" >&2; \
	    exit 1; \
	  fi; \
	done

check-db-env:
	@if [ -z "$$DATABASE_URL" ]; then \
	  printf '%s\n' 'Set DATABASE_URL or POSTGRES_PASSWORD in .env for local database commands.' >&2; \
	  exit 1; \
	fi

install:
	pnpm install --no-frozen-lockfile

db: check-db-env
	pnpm --dir apps/api exec prisma generate
	pnpm --dir apps/api exec prisma migrate deploy
	pnpm --dir apps/api run db:seed

demo: check-db-env
	SEED_DEMO_USERS=true pnpm --dir apps/api run db:seed

api: check-auth-env check-db-env
	pnpm --dir apps/api run start:dev

web:
	pnpm --dir apps/web run dev

test:
	pnpm run test

build:
	pnpm run build

clean:
	pnpm run clean
