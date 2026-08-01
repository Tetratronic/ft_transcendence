## The big picture

This is a **monorepo**: one Git repo containing multiple separate apps/packages, managed together via `pnpm` workspaces (see `pnpm-workspace.yaml`, which says "treat everything under `apps/*` as a package"). You have three pieces working together:

```mermaid
flowchart LR
    Browser -->|HTTP requests| Web[Next.js apps/web<br/>port 3000]
    Web -->|fetch with cookies| Api[NestJS apps/api<br/>port 3001]
    Api -->|Prisma ORM| DB[(PostgreSQL<br/>Docker container)]
```

- **`apps/web`** — Next.js frontend, the thing users see in their browser.
- **`apps/api`** — NestJS backend, a REST API that handles auth, business logic, and talks to the database.
- **PostgreSQL** — runs in Docker (defined in `compose.yaml`), the actual database storing users, tokens, etc.

They're independent Node.js processes that only communicate over HTTP — the frontend never touches the database directly.

## The frontend (`apps/web`) — Next.js

Next.js is a React framework. Key things happening here:

- **App Router**: the `app/` folder maps directly to URLs. `app/page.tsx` → `/`, `app/login/page.tsx` → `/login`, `app/dashboard/page.tsx` → `/dashboard`. `app/layout.tsx` wraps every page (fonts, `<html>`/`<body>`, global CSS).
- **`"use client"`**: by default Next.js renders components on the server. Adding this directive (see `auth-form.tsx`, `dashboard/page.tsx`) marks a component as interactive/client-side, needed here because they use React state (`useState`) and browser APIs like `fetch`.
- **How login works from the browser's perspective**:
  1. `app/page.tsx` just redirects to `/login`.
  2. `/login` renders `<AuthForm mode="login" />` (in `components/auth-form.tsx`).
  3. On submit, it does `fetch("http://localhost:3001/auth/login", { credentials: "include", ... })`. `credentials: "include"` is important — it tells the browser to send/receive cookies even though the API is on a different port (cross-origin).
  4. On success, it navigates to `/dashboard`.
  5. `/dashboard` calls `GET /auth/me` on mount to fetch the logged-in user, and redirects back to `/login` if that fails (no valid session).
- There's also a plain `<a href="http://localhost:3001/auth/github">` link for GitHub login — that's a full page navigation, not a `fetch`, because OAuth requires actual browser redirects to GitHub's site.

## The backend (`apps/api`) — NestJS

NestJS is an opinionated backend framework built on Express, structured around **modules, controllers, and services**, with dependency injection (similar spirit to Angular).

- **`main.ts`** — the entry point. It boots the app, adds `cookie-parser` (so `request.cookies` works), a global `ValidationPipe` (auto-validates incoming request bodies against DTOs), and CORS config allowing only `http://localhost:3000` with credentials — this is why the frontend on port 3000 is allowed to send cookies to the API on port 3001.
- **`app.module.ts`** — the root module, wires together `ConfigModule` (reads `.env` files), `PrismaModule`, `AuthModule`, `UsersModule`.
- **Modules** (`AuthModule`, `UsersModule`, `PrismaModule`) each bundle a **controller** (defines HTTP routes) + **service** (business logic) + whatever providers they need. Nest's DI container automatically constructs and injects these into each other's constructors.

### Auth flow in detail

This is the meatiest part. The API supports two ways to log in: **email/password** and **GitHub OAuth**, and issues **two JWTs stored in httpOnly cookies**.

**Email/password (`auth.controller.ts` + `auth.service.ts`):**
- `POST /auth/register` → hashes the password with `bcrypt`, creates a `User` row via Prisma, then calls `createSession`.
- `POST /auth/login` → looks up user by email, verifies password with `bcrypt.compare`.
- `createSession(userId, username)` issues:
  - an **access token** (JWT, 15 min expiry, signed with `JWT_ACCESS_SECRET`) — used to authenticate normal requests.
  - a **refresh token** (JWT, 30 day expiry, signed with `JWT_REFRESH_SECRET`) — used only to get new access tokens. Its hash is also stored in the `RefreshToken` table so it can be revoked (e.g. on logout).
  - Both are set as **httpOnly cookies** (`access_token`, `refresh_token`) — httpOnly means JavaScript in the browser can't read them, which protects against XSS token theft. The access token cookie is valid on all paths (`/`), while the refresh token cookie is scoped to `/auth` only, limiting its exposure.
- Protected routes use `@UseGuards(JwtAuthGuard)`, e.g. `GET /auth/me`. This guard runs `jwt.strategy.ts`, which pulls the JWT out of the `access_token` cookie and verifies it. If valid, `request.user` is populated.
- `POST /auth/refresh` reads the refresh token cookie, verifies it against the DB record (checking it's not revoked/expired), then issues a fresh pair of tokens (rotating refresh tokens — good security practice).
- `POST /auth/logout` revokes the refresh token in the DB and clears both cookies.

**GitHub OAuth (`github.strategy.ts`):**
- `GET /auth/github` — hits `AuthGuard('github')`, which redirects the browser to GitHub's authorization page.
- GitHub redirects back to `GET /auth/github/callback` with a code; Passport exchanges it behind the scenes and calls `validate()`, which calls `authService.findOrCreateGitHubUser` — creating a `User` + `OAuthAccount` row if this is their first login.
- The controller then calls `createSession` (same as above) and redirects to the frontend's `/dashboard`.

This is all built on **Passport.js** strategies (`passport-jwt`, `passport-github2`), which Nest wraps via `@nestjs/passport`.

## The database — Prisma + PostgreSQL

- **PostgreSQL** runs as a Docker container (`compose.yaml`). You start it with `docker compose up -d postgres`; data persists in a Docker volume even if the container restarts.
- **Prisma** (`prisma/schema.prisma`) is an ORM: you define your data models in this schema file, and Prisma generates a fully-typed TypeScript client (`@prisma/client`) plus SQL migrations.
- Your schema currently has 3 models:
  - `User` — email, username, password hash, 2FA fields.
  - `OAuthAccount` — links a `User` to an external provider account (GitHub), so a user could theoretically link multiple providers.
  - `RefreshToken` — tracks issued refresh tokens for revocation/session management.
- `PrismaService` (`src/prisma/prisma.service.ts`) just extends `PrismaClient` and connects on module init — then it's injected into `AuthService`/`UsersService` like any other Nest provider.
- Common Prisma commands (from `apps/api/package.json`): `pnpm db:migrate` (create/apply a migration from schema changes), `pnpm db:generate` (regenerate the client), `pnpm db:studio` (a GUI to browse your DB).

## Running it all

Based on the scripts you have:

**Tool Call: find . -maxdepth 3 -iname ".env*" 2>/dev/null**
Status: Completed

Terminal:
```
./apps/api/.env
./apps/api/.env.example
./apps/web/.env.local
./apps/web/.env.example
./.env
./.env.example

```


## Assistant

Good, those are already set up per the `README.md`. Typical dev workflow:

```sh
# from the repo root
docker compose up -d postgres        # start the database
cd apps/api && pnpm db:migrate       # apply schema to the DB (first time / after schema changes)
pnpm start:dev                       # run the NestJS API on :3001
```

```sh
# in another terminal
cd apps/web
pnpm dev                             # run Next.js on :3000
```

Then visit `http://localhost:3000`, which redirects to `/login`.

## Summary of "why" the pieces exist

| Piece | Purpose |
|---|---|
| pnpm workspace | Manage frontend + backend as one repo without duplicating `node_modules` |
| Next.js (`apps/web`) | Renders UI, routes pages by folder structure, calls the API via `fetch` |
| NestJS (`apps/api`) | REST API: auth, validation, business logic, structured via modules/controllers/services + DI |
| Passport strategies | Pluggable auth mechanisms (local JWT check, GitHub OAuth) |
| JWT access/refresh cookies | Short-lived access token for normal requests + longer-lived refresh token to renew sessions, without keeping passwords or long-lived secrets in the browser's reach (httpOnly) |
| Prisma | Type-safe database access + migrations, so you write `prisma.user.findUnique(...)` instead of raw SQL |
| PostgreSQL/Docker | The actual persistent data store, isolated in a container so it's easy to reset/reproduce |

This is a genuinely well-structured starter — the auth system alone (bcrypt hashing, JWT rotation, revocable refresh tokens, OAuth) reflects real production patterns, not toy code. If you want, I'm happy to walk through any single piece in more depth (e.g., how Nest's dependency injection actually resolves `PrismaService` into `AuthService`, or how Next.js Server vs Client Components differ) — just point me at what's confusing.
