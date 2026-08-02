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

## Part 1: NestJS Dependency Injection

### The core idea

Instead of a class creating its own dependencies (`new PrismaService()`), it just declares what it needs in its constructor, and a container (Nest's DI system) figures out how to build and hand it everything. This is called **Inversion of Control**.

```typescript
// apps/api/src/auth/auth.service.ts
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}
```

`AuthService` never writes `new PrismaService()`. It just says "give me a `PrismaService`," and Nest resolves it.

### How does Nest know what `PrismaService` even is?

This relies on two things working together:

1. **`reflect-metadata`** (a dependency you have in `package.json`) — TypeScript, when compiled with `emitDecoratorMetadata`, records the types of a class's constructor parameters as metadata attached to the class. So at runtime, Nest can literally ask "what are the types of `AuthService`'s constructor arguments?" and get back `[PrismaService, UsersService, JwtService, ConfigService]`.
2. **`@Injectable()`** — marks a class as something Nest is allowed to construct and manage. Without it, Nest won't know to treat `PrismaService` as an injectable provider.

### Providers live inside Modules

A **module** (`@Module({...})`) is a registry that says: "here are the providers (services) I own, here are the providers I'm willing to share (`exports`), and here are other modules whose exported providers I want to use (`imports`)."

Look at the actual chain in your app:

```typescript
// prisma.module.ts
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

```typescript
// users.module.ts
@Module({
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

```typescript
// auth.module.ts
@Module({
  imports: [JwtModule.register({}), UsersModule],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, GitHubStrategy],
})
export class AuthModule {}
```

Notice: `AuthModule` imports `UsersModule` (so it can use `UsersService`) and `JwtModule` (so it can use `JwtService`), but it does **not** import `PrismaModule`. Yet `AuthService` injects `PrismaService` just fine. Why? Because `PrismaModule` is decorated with `@Global()`. A global module's exports become available to *every* module in the app without needing to be explicitly imported — that's why it only needs to be imported once, in `AppModule`:

```typescript
// app.module.ts
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AuthModule, UsersModule],
  ...
})
```

`ConfigModule` does the same trick with `isGlobal: true`, which is why `ConfigService` can be injected anywhere (like in `github.strategy.ts`) without every module importing `ConfigModule`.

### Visualizing the actual graph in your app

```mermaid
flowchart TD
    AppModule --> ConfigModule
    AppModule --> PrismaModule
    AppModule --> AuthModule
    AppModule --> UsersModule
    AuthModule --> UsersModule
    AuthModule --> JwtModule
    AuthModule --> AuthController
    AuthModule --> AuthService
    AuthModule --> JwtStrategy
    AuthModule --> GitHubStrategy
    AuthService -.injects.-> PrismaService
    AuthService -.injects.-> UsersService
    AuthService -.injects.-> JwtServiceLib[JwtService]
    AuthService -.injects.-> ConfigService
    UsersService -.injects.-> PrismaService
```

### What happens at boot time (`main.ts`)

```typescript
const app = await NestFactory.create(AppModule);
```

This single line triggers a whole resolution process:
1. Nest reads `AppModule`'s metadata, recursively walks every imported module.
2. For each provider it finds, it inspects the constructor's parameter types.
3. It builds a dependency graph and instantiates everything bottom-up — i.e., `PrismaService` (no dependencies) gets built first, then `UsersService` (needs `PrismaService`), then `AuthService` (needs `UsersService` + `PrismaService` + others), etc.
4. If something can't be resolved — say you forgot to import `UsersModule` into `AuthModule` — Nest throws a clear error *at startup*, not at runtime when a request comes in. That's a big advantage: broken wiring fails fast.

### Scope: everything here is a singleton by default

Nest creates **one instance** of `PrismaService`, `AuthService`, etc., for the entire application's lifetime, and reuses it for every request. That's why `PrismaService` extending `PrismaClient` and calling `$connect()` once in `onModuleInit()` works well — you get one shared DB connection pool, not one per request.

### Guards are part of this system too

```typescript
@UseGuards(JwtAuthGuard)
@Get('me')
async me(@Req() request: Request & { user: AccessTokenPayload }) { ... }
```

`JwtAuthGuard extends AuthGuard('jwt')` — the `'jwt'` string tells Passport to use whichever strategy was registered under that name, which is your `JwtStrategy` (registered implicitly by `PassportStrategy(Strategy)` with no name, defaulting to `'jwt'`). When a request hits `/auth/me`:

1. Nest sees the `@UseGuards` decorator and runs the guard *before* the route handler.
2. The guard delegates to Passport, which calls `JwtStrategy.validate()` after extracting/verifying the token from the cookie.
3. Whatever `validate()` returns becomes `request.user`.
4. Only if the guard returns `true` (token valid) does Nest proceed to actually call `me()`. Otherwise it short-circuits with a 401.

This is also dependency-injected: `JwtStrategy` itself is a provider with `ConfigService` injected into its constructor to read `JWT_ACCESS_SECRET`.

---

## Part 2: Server vs. Client Components in Next.js

This is the single biggest mental shift coming from plain React, so it's worth being precise.

### The default: Server Components

In the App Router (`app/`), **every component is a Server Component unless you say otherwise**. Server Components:
- Run only on the server (during the request, or at build time), never ship their JS to the browser.
- Can be `async` and do server-side work directly (read a file, query a DB, call `redirect()`).
- Cannot use browser-only things: no `useState`, `useEffect`, `onClick`, no `fetch` triggered by user interaction — because there's no "browser runtime" for them at all, only server execution.

Your `app/page.tsx` is a Server Component:

```tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/login");
}
```

When a browser requests `/`, this function runs **on the Next.js server**, immediately issues an HTTP redirect, and the browser never even renders this component's output — no JS bundle for it is sent to the client at all.

`app/login/page.tsx` is also a Server Component:

```tsx
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
```

It runs on the server and renders... a client component.

### Opting into the browser: `"use client"`

`components/auth-form.tsx` starts with:

```tsx
"use client";
```

This directive marks a **boundary**. Everything below this file (and its own JS) gets bundled and sent to the browser, and it becomes a normal, interactive React component that supports `useState`, `useRouter`, event handlers, and `fetch` calls triggered by user actions — exactly what `AuthForm` needs (form state, submit handler, click-triggered network requests).

```mermaid
flowchart LR
    subgraph Server[Runs on server only]
        Page["/login/page.tsx<br/>(Server Component)"]
    end
    subgraph Client[Shipped to & runs in browser]
        Form["AuthForm<br/>(&quot;use client&quot;)"]
    end
    Page -->|renders| Form
```

Important nuance: once you cross into `"use client"`, everything that component imports and renders is also treated as client code by default (unless it explicitly passes server-rendered children as props). That's a one-way door — a Server Component can render a Client Component, but a Client Component can't turn back around and become server-only mid-tree.

### Why does `dashboard/page.tsx` need `"use client"` too?

```tsx
"use client";
...
export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/auth/me`, { credentials: "include" })
      ...
  }, [router]);
```

This *could* have been done differently — fetching `/auth/me` on the server and rendering the result directly, which is usually the more "Next.js-idiomatic" approach and avoids a loading flash. But there's a concrete reason it's done client-side here: **the httpOnly cookies**. The cookie set by the API is scoped to `localhost:3001`. When the Next.js *server* renders a page, it makes its own HTTP request that doesn't automatically carry the browser's cookies for a different origin unless you manually read `cookies()` from the incoming request and forward them yourself. Doing the `fetch` in the browser via `"use client"` + `useEffect` sidesteps that entirely, since the browser already holds and automatically attaches the `access_token`/`refresh_token` cookies for the API's origin.

The tradeoff: this page will briefly render with `user === null` before the effect resolves — that's the "hydration then fetch" pattern, as opposed to Server Components' "data ready before first paint" pattern.

### Rendering + hydration, end to end

Here's what actually happens when you load `/dashboard` in the browser:

1. Browser requests `/dashboard`.
2. Next.js server renders the Server Component tree (in this case trivial — `DashboardPage` itself is client, so mostly just its placeholder) into HTML, sends it down.
3. Browser paints that HTML immediately (fast first paint).
4. Browser downloads the JS bundle for the Client Components (`DashboardPage`) and **hydrates** them — React attaches event listeners and takes over, turning static HTML into an interactive app.
5. `useEffect` fires post-hydration, runs the `fetch("/auth/me")`, and once it resolves, `setUser(...)` triggers a re-render showing the actual username.
6. If the fetch fails (401 because no valid cookie), it calls `router.replace("/login")` — a **client-side navigation** (no full page reload, React Router-style).

### Quick rule of thumb

| | Server Component (default) | Client Component (`"use client"`) |
|---|---|---|
| Runs | Server only | Server (first render) + browser (hydration & after) |
| Can use `useState`/`useEffect`/`onClick` | No | Yes |
| Can `await` a DB call / secret env var directly | Yes | No (would leak into the bundle) |
| Ships JS to browser | No | Yes |
| Good for | Static content, layout, data fetched server-side, redirects | Forms, anything with interactivity or browser-only APIs |
