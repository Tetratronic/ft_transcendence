# Run the full Docker stack with `make`; use `make dev` for local Node development.

.DEFAULT_GOAL := all

-include .env

COMPOSE := docker compose --profile dev

POSTGRES_USER     ?= transcendence
POSTGRES_PASSWORD ?= transcendence
POSTGRES_DB       ?= transcendence
POSTGRES_PORT     ?= 5432

export DATABASE_URL        ?= postgresql://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@localhost:$(POSTGRES_PORT)/$(POSTGRES_DB)?schema=public
# These are development-only defaults; Compose requires real secrets.
export NODE_ENV             := development
export JWT_ACCESS_SECRET    := $(or $(JWT_ACCESS_SECRET),dev-access-secret)
export JWT_REFRESH_SECRET   := $(or $(JWT_REFRESH_SECRET),dev-refresh-secret)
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

.PHONY: all help up start down dev install db demo api web test build clean fclean re

all: up

up:
	$(COMPOSE) up --build

start:
	$(COMPOSE) up --build -d

down:
	$(COMPOSE) down

help:
	@printf '%s\n' 'make       - build and start the full Docker stack (default)' 'make start - build and start the stack in the background' 'make down  - stop and remove stack containers (keep database data)' 'make dev   - install, migrate, seed categories, start API and web locally' 'make db    - apply migrations and seed categories (no demo accounts)' 'make demo  - explicitly seed/reset local demo accounts and roles' 'make test  - run infrastructure, API, SQL migration and web tests' 'make build - build both apps' 'make clean - stop the stack and remove build output' 'make fclean - clean and remove local dependencies' 'make re    - fclean, then rebuild and start the stack'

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

clean: down
	pnpm run clean

fclean: down
	pnpm run fclean

re: fclean all
