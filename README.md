*This project has been created as part of the 42 curriculum by abenkaro, mhoussas, hfalati, zel-yama.*

# Ring Zero — `ft_transcendence`

**Ring Zero** is a full-stack, real-time cybersecurity social and team-collaboration platform where security researchers, students, and Capture The Flag (CTF) players publish technical writeups, track live competitions, form CTF teams, connect with peers, and communicate in real time.

---

## Table of Contents

1. [Description](#description)
2. [Team Information](#team-information)
3. [Project Management](#project-management)
4. [Instructions](#instructions)
5. [Technical Stack](#technical-stack)
6. [Database Schema](#database-schema)
7. [Features List](#features-list)
8. [Modules](#modules)
9. [Individual Contributions](#individual-contributions)
10. [Resources](#resources)

---

## Description

### Project Overview & Goal

Built as the final Common Core group project at **42 / 1337**, **Ring Zero** addresses a common fragmentation problem in the cybersecurity learning community: CTF schedules live on one site, writeups on personal blogs, team recruitment on scattered forum threads, and coordination on external chat servers. Ring Zero brings the entire workflow into a single, secure, multi-user web application.

### Key Highlights

- **Community Feed & Writeups**: Publish, edit, like, and comment on categorized posts (`CTF`, `News`, `Learning`, `General`, and `Team`) with per-user scoped image uploads and automatic URL linkification.
- **CTF Teams (Organizations)**: Create and customize cybersecurity teams, recruit members via outgoing invitations or incoming join requests, manage `OWNER` / `ADMIN` / `USER` team roles, and publish team-authored posts.
- **Real-Time Direct Chat & Presence**: Instant 1-on-1 messaging over authenticated WebSockets (`Socket.IO`) with optimistic delivery, read receipts, unread counters, and live friend online/offline presence indicators.
- **Hardened Authentication & 2FA**: Email/password registration with email verification and password recovery, GitHub OAuth 2.0 login, rotating `httpOnly` JWT/refresh cookies, and TOTP Two-Factor Authentication with AES-256-GCM secret encryption and single-use recovery codes.
- **Role-Based Administration & Moderation**: Granular permission matrix (`USER`, `MODERATOR`, `ADMIN`) with a dedicated `/admin` console for user CRUD, account bans (including instant WebSocket disconnection), role assignment, and content/team moderation.
- **Advanced Search & Live CTFtime Hub**: Filterable, sortable, paginated search across posts, members, and teams, paired with a cached backend proxy for live and upcoming [CTFtime](https://ctftime.org/) events.
- **Single-Command HTTPS Deployment**: Containerized with Docker Compose behind an NGINX TLS 1.2/1.3 reverse proxy, including accessible **Privacy Policy** (`/privacy`) and **Terms of Service** (`/terms`) pages.

---

## Team Information

All four team members contributed actively as full-stack **Developers** across both the mandatory core and the chosen modules, while holding the required leadership roles defined by the subject:

| Login | Name | Assigned Role(s) | Responsibilities |
| :--- | :--- | :--- | :--- |
| **`abenkaro`** | Aymane Benkaroum | **Technical Lead / Architect** & Developer | Defined the monorepo architecture, technology stack, security model, Docker/NGINX HTTPS infrastructure, and CI pipeline; reviewed critical pull requests; implemented authentication, OAuth 2.0, TOTP 2FA, real-time notifications, CTFtime integration, and legal pages. |
| **`mhoussas`** | Mohamed Houssas | **Project Manager (PM) / Team Manager** & Developer | Organized team syncs and sprint milestones, tracked task progress and blockers, coordinated cross-module integration, and maintained workflow tooling; designed and implemented the real-time WebSocket chat system, live user presence tracking, and the friendship/blocking lifecycle. |
| **`hfalati`** | Hamza Falati | **Product Owner (PO)** & Developer | Defined the Ring Zero product vision, maintained and prioritized the feature backlog, aligned deliverables with user needs and 42 evaluation criteria; implemented the community feed, posts/likes/comments, advanced search engine, RBAC admin console, and visual design system. |
| **`zel-yama`** | Zakaria El Yamani | **Developer** | Implemented, tested, and documented full-stack user and organization features, owning user profiles, account settings, user/team avatar upload pipelines, and the complete CTF Teams system (directory, invitations, join requests, member roles, and team posts). |

---

## Project Management

### Work Organization & Methodology

- **Iterative Feature Verticals**: We divided the application into four cohesive domain verticals (Auth/Infra/Notifications, Chat/Friends/Presence, Feed/Search/Admin, and Profiles/Teams) so every member owned end-to-end database schemas, NestJS endpoints, and Next.js interfaces.
- **Branching & Code Reviews**: All work was developed on scoped feature/fix branches (`feat/*`, `fix/*`, `refactor/*`, `chore/*`) and merged through **GitHub Pull Requests** (70+ PRs). Every critical change was reviewed by at least one teammate before merging into `dev` and `main`.
- **Commit Standards & Automated Gates**: We enforced [Conventional Commits](https://www.conventionalcommits.org/) locally using **Husky** + **Commitlint** hooks, and ran automated workspace linting, TypeScript type-checking, unit/migration/infra tests, Next.js/NestJS builds, and Docker Compose validation on every push and PR via **GitHub Actions CI**.
- **Regular Syncs**: We held regular in-person syncs at the 1337 campus alongside quick daily check-ins to resolve schema dependencies, API contract changes, and merge conflicts early.

### Tools & Communication Channels

- **Task & Code Tracking**: GitHub Issues, GitHub Pull Requests, and GitHub Actions CI (`.github/workflows/ci.yml`).
- **Communication**: Dedicated team **Discord** server (voice channels for pair-debugging and text channels for API/schema announcements) and in-person whiteboard sessions.

---

## Instructions

### Prerequisites

#### Containerized Deployment (Recommended — Single Command)
- **Docker Engine** `>= 24.0` and **Docker Compose** `v2` (`docker compose` plugin)
- **GNU Make** (optional convenience wrapper) and **OpenSSL** (to generate random secrets)
- **Browser**: Latest stable **Google Chrome** (also compatible with Firefox and Edge)

#### Local Development Without Docker (Optional)
- **Node.js** `>= 22` (CI runs Node.js `24`)
- **pnpm** `12.15.0` (`npm install -g pnpm@12.15.0`)
- **PostgreSQL** `17` running locally on port `5432`

---

### 1. Clone & Configure Environment Variables

Clone the repository and create your local `.env` file from the provided `.env.example` template (`.env` is git-ignored):

```bash
git clone <repository-url> ft_transcendence
cd ft_transcendence
cp .env.example .env
```

Populate the required secrets in `.env`. You can generate strong random secrets directly from your terminal:

```bash
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 16)|" .env
sed -i "s|^JWT_ACCESS_SECRET=.*|JWT_ACCESS_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^JWT_REFRESH_SECRET=.*|JWT_REFRESH_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^TWO_FACTOR_ENCRYPTION_KEY=.*|TWO_FACTOR_ENCRYPTION_KEY=$(openssl rand -base64 32)|" .env
```

#### Environment Variables Reference (`.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `POSTGRES_DB` / `POSTGRES_USER` | Yes | PostgreSQL database and user name (default: `transcendence`). |
| `POSTGRES_PASSWORD` | Yes | Password for the PostgreSQL database container. |
| `PUBLIC_URL` | Yes | Public HTTPS entry URL (default: `https://localhost:8443`). |
| `HTTPS_PORT` / `HTTP_PORT` | No | Host ports bound by the NGINX proxy (`8443` HTTPS, `8080` HTTP redirect). |
| `JWT_ACCESS_SECRET` | Yes | Secret key used to sign 15-minute access tokens and 2FA challenge tokens. |
| `JWT_REFRESH_SECRET` | Yes | Secret key used to sign 30-day rotating refresh tokens. |
| `TWO_FACTOR_ENCRYPTION_KEY` | Yes | 32-byte key (64 hex chars or base64) for AES-256-GCM encryption of TOTP secrets. |
| `GITHUB_CLIENT_ID` | Yes* | GitHub OAuth App Client ID (use placeholder string if not testing GitHub OAuth). |
| `GITHUB_CLIENT_SECRET` | Yes* | GitHub OAuth App Client Secret (use placeholder string if not testing GitHub OAuth). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM` | Yes | Outbound SMTP server settings (`mailpit` on port `1025` by default for local dev). |
| `SEED_DEMO_USERS` | No | Seeds ready-to-use demo accounts on startup when `true` (default: `true`). |
| `CTFTIME_CACHE_TTL_SECONDS` | No | In-memory cache TTL in seconds for CTFtime API responses (default: `600`). |

> **GitHub OAuth Setup**: Create an OAuth App at [GitHub Developer Settings](https://github.com/settings/developers), set the **Authorization callback URL** to `https://localhost:8443/api/auth/github/callback`, and paste `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` into `.env`. If you only want to test email/password login first, set both to `placeholder` so Docker Compose variable validation succeeds.

---

### 2. Run with Docker Compose (Single Command)

To build and launch the complete production-like stack (**PostgreSQL 17**, **NestJS API**, **Next.js Web**, **NGINX TLS Proxy**, plus **Mailpit** for capturing verification and password-reset emails locally):

```bash
docker compose --profile dev up --build
```

*(Alternatively, if using an external SMTP server configured in `.env`, run `make up` or `docker compose up --build`.)*

On startup, the containers automatically:
1. Initialize PostgreSQL and wait for health checks (`pg_isready`).
2. Apply all Prisma SQL migrations and seed default post categories (and demo users if `SEED_DEMO_USERS=true`).
3. Start the NestJS API (`:3001`) and Next.js server (`:3000`) on the internal Docker network.
4. Generate a self-signed TLS certificate (`infra/nginx/10-generate-cert.sh`) and expose the entire application exclusively over **HTTPS**.

#### Accessing the Application

- **Web Application (HTTPS)**: [https://localhost:8443](https://localhost:8443) *(accept the browser's self-signed certificate prompt once; HTTP requests to `http://localhost:8080` redirect automatically to HTTPS)*.
- **Mailpit Web Inbox (`--profile dev`)**: [http://localhost:8025](http://localhost:8025) *(view registration verification and password reset emails)*.
- **Legal Pages**: [https://localhost:8443/privacy](https://localhost:8443/privacy) and [https://localhost:8443/terms](https://localhost:8443/terms) *(also linked in the application footer and sidebar)*.

#### Seeded Demo Accounts (`SEED_DEMO_USERS=true`)

| Role | Email | Username | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `admin` | `Admin12345` |
| **Moderator** | `moderator@example.com` | `moderator` | `Moderator12345` |
| **User** | `ali@example.com` | `ali` | `Ali12345` |
| **User** | `sara@example.com` | `sara` | `Sara12345` |

---

### 3. Useful Commands & Local Development

```bash
# Run infrastructure, API unit, SQL migration (PGlite), and web test suites
make test

# Build both NestJS API and Next.js Web workspaces locally
make build

# Run locally without Docker (requires local PostgreSQL on localhost:5432)
make dev

# Stop containers / stop and wipe persistent Docker volumes
docker compose down
docker compose down -v
```

---

## Technical Stack

### Architecture Overview

```text
Browser ──HTTPS (TLS 1.2/1.3 :8443)──► NGINX Reverse Proxy
                                         ├── /api/*        ──► NestJS 12 API (:3001) ──► PostgreSQL 17 (:5432)
                                         ├── /socket.io/*  ──► NestJS Socket.IO Gateway (:3001)
                                         └── /*            ──► Next.js 16 App Router (:3000)
```

### Frontend (`apps/web`)

- **Next.js 16.4 (App Router) & React 19.3**: Combines Server Components (for server-side session checks, layouts, and SEO metadata) with interactive Client Components.
- **TypeScript 5**: End-to-end static typing across API payloads, WebSocket events, and UI props.
- **Tailwind CSS v4 & Custom Design System (`shadcn/ui` + `@base-ui/react`)**: Responsive dark cybersecurity aesthetic built with semantic OKLCH design tokens, Geist typography, `cmdk` command menus, and `lucide-react` icons.
- **Zod v4 & React Hook Form**: Declarative client-side form and input validation mirroring backend rules.
- **Socket.IO Client & Sonner**: Shared real-time WebSocket context (`RealtimeProvider`) and toast feedback (`withMutationToast`).

### Backend (`apps/api`)

- **NestJS 12.6 (Express Platform) & TypeScript 5**: Modular dependency-injected architecture organized into 18 domain modules.
- **Prisma ORM 6.19**: Type-safe database client, multi-file domain schema (`apps/api/prisma/schema/*.prisma`), interactive transactions, and versioned SQL migrations.
- **Passport.js (`passport-jwt`, `passport-github2`), `bcrypt`, `otplib`, & Node `crypto`**: Cookie-based JWT access/refresh authentication, GitHub OAuth 2.0, `bcrypt` password hashing (12 salt rounds), SHA-256 refresh token hashing, and AES-256-GCM encrypted TOTP 2FA with QR codes (`qrcode`).
- **Socket.IO (`@nestjs/websockets`)**: Authenticated real-time gateways for direct chat, presence, and live notifications.
- **Validation & Hardening**: Global `ValidationPipe` (`class-validator` / `class-transformer`), `Zod` WebSocket payload schemas, `helmet` HTTP security headers, `@nestjs/throttler` rate limiting, `multer` file upload filtering, `nodemailer` SMTP delivery, and `@nestjs/swagger` API docs in development.

### Database & Infrastructure

- **PostgreSQL 17 (`postgres:17-alpine`)**: Chosen for strict relational integrity across 15 interconnected tables, ACID transactions (critical for atomic notification writes, direct-conversation pair uniqueness, and row-level `SELECT ... FOR UPDATE` locking during 2FA verification), native `TEXT[]` array columns for skills/categories, and fast case-insensitive filtering.
- **Docker Compose & NGINX**: Layer-cached BuildKit builds running as non-root `node` user with `pnpm` workspaces (`pnpm@12.15.0`), container healthchecks, loopback-only database port binding, and NGINX TLS termination + WebSocket upgrade routing.
- **Testing & Quality**: **Jest** (API unit specs), **PGlite** (`@electric-sql/pglite` for running real PostgreSQL SQL migration tests in-memory), and Node's built-in `node:test` runner (infrastructure and frontend tests).

### Justification of Major Technical Choices

1. **Monorepo with `pnpm` Workspaces**: Keeps `apps/api`, `apps/web`, and `infra` synchronized in one repository with deterministic lockfile installs and unified CI checks.
2. **Separate NestJS Backend + Next.js Frontend behind NGINX**: Gives clear separation of concerns—NestJS excels at structured REST controllers, guards, and stateful Socket.IO gateways, while Next.js handles SSR, routing, and UI rendering—unified under a single HTTPS origin (`https://localhost:8443`) so `httpOnly` `SameSite=Lax` cookies and WebSockets work seamlessly without cross-origin credential leaks.
3. **Prisma + PostgreSQL over NoSQL**: Ring Zero's domain (friendships, blocks, team memberships, unread message pointers, role permissions) is deeply relational; foreign-key cascades and composite unique constraints prevent race conditions and orphaned records at the database engine level.

---

## Database Schema

The Prisma schema is organized into six domain files under `apps/api/prisma/schema/` (`schema.prisma`, `user.prisma`, `social.prisma`, `team.prisma`, `post.prisma`, `chat.prisma`, `notification.prisma`).

### Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| userProfile : "has profile"
    User ||--o{ OAuthAccount : "links OAuth"
    User ||--o{ RefreshToken : "holds sessions"
    User ||--o{ Friendship : "requests / receives"
    User ||--o{ Block : "blocks / blocked by"
    User ||--o{ Teams : "owns"
    User ||--o{ TeamMember : "joins"
    User ||--o{ TeamInvitation : "invites / invited"
    User ||--o{ TeamJoin : "applies"
    User ||--o{ Post : "authors"
    User ||--o{ Like : "likes"
    User ||--o{ Comment : "writes"
    User ||--o{ ConversationParticipant : "participates"
    User ||--o{ Message : "sends"
    User ||--o{ MessageReadState : "reads"
    User ||--o{ Notification : "receives / triggers"

    Category ||--o{ Post : "categorizes"
    Teams ||--o{ TeamMember : "has members"
    Teams ||--o{ TeamInvitation : "sends invites"
    Teams ||--o{ TeamJoin : "receives requests"
    Teams ||--o{ Post : "publishes team posts"

    Post ||--o{ Like : "receives"
    Post ||--o{ Comment : "has"

    Conversation ||--o{ ConversationParticipant : "includes"
    Conversation ||--o{ Message : "contains"
    Message ||--o{ MessageReadState : "tracks reads"
    Message ||--o{ Message : "replies to"
```

### Models, Relationships & Key Fields

| Domain | Model | Key Fields & Data Types | Relationships & Constraints |
| :--- | :--- | :--- | :--- |
| **Users & Auth** | `User` | `id` (`String @id`), `email` (`String? @unique`), `username` (`String @unique`), `role` (`GlobalRole`: `USER`\|`MODERATOR`\|`ADMIN`), `passwordHash` (`String?`), `bannedAt` (`DateTime?`), `twoFactorEnabled` (`Boolean`), `twoFactorSecret` (`String?`), `twoFactorRecoveryCodeHashes` (`String[]`), `emailVerified` (`Boolean`) | 1:1 `userProfile`; 1:N `OAuthAccount`, `RefreshToken`, `Post`, `Like`, `Comment`, `Notification`. |
| **Users & Auth** | `userProfile` | `id` (`String`), `id_user` (`String @unique`), `name`, `lastName`, `bio`, `headline`, `imageUrl`, `country`, `timezone` (`String?`), `skills`, `interests`, `tools` (`String[]`), `level` (`HackerLevel`), social/CTF URLs | Belongs to `User` (`onDelete: Cascade`). |
| **Users & Auth** | `OAuthAccount` | `id` (`String`), `userId` (`String`), `provider` (`OAuthProvider`: `GITHUB`), `providerAccountId` (`String`) | Belongs to `User`; `@@unique([provider, providerAccountId])`. |
| **Users & Auth** | `RefreshToken` | `id` (`String`), `userId` (`String`), `tokenHash` (`String @unique`), `expiresAt` (`DateTime`), `revokedAt` (`DateTime?`) | Belongs to `User` (`onDelete: Cascade`). |
| **Social** | `Friendship` | `id` (`String`), `requesterId` (`String`), `addresseeId` (`String`), `status` (`FriendshipStatus`: `PENDING`\|`ACCEPTED`), `createdAt` (`DateTime`) | Links two `User` records; `@@unique([requesterId, addresseeId])`. |
| **Social** | `Block` | `id` (`String`), `blockerId` (`String`), `blockedId` (`String`), `createdAt` (`DateTime`) | Links two `User` records; `@@unique([blockerId, blockedId])`. |
| **Teams** | `Teams` | `id` (`String`), `name` (`String`), `slug` (`String @unique`), `bio` (`String`), `tagline` (`VarChar(160)`), `category` (`String[]`), `status` (`Boolean`), `imageUrl`, `country`, `Owner_id` (`String`) | Owned by `User`; 1:N `TeamMember`, `TeamInvitation`, `TeamJoin`, `Post`. |
| **Teams** | `TeamMember` | `id` (`String`), `role` (`Role`: `OWNER`\|`ADMIN`\|`USER`), `User_id` (`String`), `team_id` (`String`) | Join table between `User` and `Teams`; `@@unique([User_id, team_id])`. |
| **Teams** | `TeamInvitation` | `id` (`String`), `status` (`RequestType`), `expireDate` (`DateTime`), `teamId`, `inviterId`, `inviteeId` (`String`) | Links `Teams`, inviter `User`, and invitee `User`; `@@unique([teamId, inviteeId])`. |
| **Teams** | `TeamJoin` | `id` (`String`), `status` (`RequestType`), `expireDate` (`DateTime`), `teamId`, `senderId` (`String`) | Links `Teams` and applicant `User`; `@@unique([teamId, senderId])`. |
| **Content** | `Category` | `id` (`String`), `name` (`String`), `slug` (`String @unique`), `description` (`String?`) | 1:N `Post` (seeded with `ctf`, `news`, `learning`, `general`, `team`). |
| **Content** | `Post` | `id` (`String`), `content` (`String`), `imageUrl` (`String?`), `authorId` (`String`), `categoryId` (`String`), `teamId` (`String?`), `createdAt` (`DateTime`) | Belongs to `User`, `Category`, and optional `Teams` (`onDelete: SetNull`); 1:N `Like`, `Comment`. |
| **Content** | `Like` | `id` (`String`), `userId` (`String`), `postId` (`String`), `createdAt` (`DateTime`) | Belongs to `User` and `Post`; `@@unique([userId, postId])`. |
| **Content** | `Comment` | `id` (`String`), `content` (`String`), `authorId` (`String`), `postId` (`String`), `createdAt` (`DateTime`) | Belongs to `User` and `Post` (`onDelete: Cascade`). |
| **Chat** | `Conversation` | `id` (`String`), `type` (`ConversationType`: `DIRECT`), `createdById` (`String`), `directUserLowId`, `directUserHighId` (`String?`), `lastMessageAt` (`DateTime?`) | `@@unique([directUserLowId, directUserHighId])` prevents duplicate 1:1 threads. |
| **Chat** | `ConversationParticipant` | `id` (`String`), `conversationId`, `userId` (`String`), `role` (`ConversationParticipantRole`), `lastReadMessageId` (`String?`), `isMuted` (`Boolean`) | `@@unique([conversationId, userId])`. |
| **Chat** | `Message` | `id` (`String`), `conversationId`, `senderId` (`String`), `content` (`String?`), `type` (`MessageType`: `TEXT`), `clientMessageId` (`String?`), `createdAt` (`DateTime`) | Idempotent delivery via `@@unique([conversationId, senderId, clientMessageId])`. |
| **Chat** | `MessageReadState` | `id` (`String`), `messageId`, `userId` (`String`), `readAt` (`DateTime`) | Tracks per-message read status; `@@unique([messageId, userId])`. |
| **Alerts** | `Notification` | `id` (`String`), `recipientId`, `actorId` (`String`), `likedPostId` (`String?`), `text`, `href` (`String`), `read` (`Boolean`), `createdAt` (`DateTime`) | Deduplicates repeated post likes via `@@unique([recipientId, actorId, likedPostId])`. |

---

## Features List

| Feature | Description | Team Member(s) |
| :--- | :--- | :--- |
| **Email & Password Authentication** | Secure signup, login, logout, email verification, resend-verification, and forgot/reset password flows via SMTP, backed by `bcrypt` password hashes and rotating `httpOnly` JWT/refresh cookies. | `abenkaro` |
| **GitHub OAuth 2.0** | One-click remote authentication with GitHub, automatic profile creation/linking, ban enforcement, and seamless handoff to the 2FA challenge when enabled. | `abenkaro` |
| **Two-Factor Authentication (2FA)** | Optional TOTP 2FA setup with QR code & manual secret, AES-256-GCM encryption at rest, brute-force lockout, 8 single-use recovery codes with regeneration, and login challenge verification. | `abenkaro` |
| **User Profiles & Settings** | Personal (`/profile`), public (`/profile/[username]`), and settings (`/profile/settings`) views featuring hacker level, skills/interests/tools tags, 9 social/CTF platform links, country flag, live local time by IANA timezone, and account deletion. | `zel-yama` |
| **Avatar & Image Uploads** | Validated avatar upload/delete for both users and teams (`JPG`/`PNG`/`WebP`, size limits) and per-user scoped post image uploads with automatic disk cleanup on deletion. | `zel-yama`, `hfalati` |
| **Friends & User Blocking** | Send, accept, cancel, and reject friend requests, view friends with live online status, remove friends, and block/unblock users (enforced across profile actions and direct chat). | `mhoussas`, `zel-yama` |
| **Real-Time Direct Chat** | Instant 1-on-1 messaging over Socket.IO with conversation list, unread counters, read receipts, date separators, optimistic sending with retry on error, and live participant presence. | `mhoussas` |
| **Community Feed, Likes & Comments** | Categorized feed (`/dashboard`) with pagination, post creation/editing/deletion, image attachments, clickable URLs, optimistic likes, and threaded post detail comments. | `hfalati` |
| **CTF Teams (Organizations)** | Browse/filter teams (`/team`), create teams (`/team/create`), manage settings (`/team/[teamId]/settings`), send/accept invitations, review join requests, manage `OWNER`/`ADMIN`/`USER` roles, transfer ownership, and publish team posts. | `zel-yama`, `hfalati` |
| **Advanced Multi-Entity Search** | Dedicated `/search` page across Posts, People, and Teams with category, source (`all`/`user`/`team`), and image filters, 4 sort modes (`newest`, `oldest`, `liked`, `commented`), and pagination. | `hfalati`, `zel-yama` |
| **Role-Based Admin Console** | Dedicated `/admin` dashboard for `ADMIN` and `MODERATOR` staff with platform metrics, role-permission matrix (`/admin/roles`), user CRUD, role assignment, and account banning with live socket termination. | `hfalati`, `abenkaro` |
| **Real-Time Notification System** | Persistent notification inbox (`NotificationBell` with live WebSocket badge updates) plus Sonner mutation toasts across creation, update, and deletion actions. | `abenkaro`, `zel-yama` |
| **Live CTFtime Events Hub** | `/ctfs` directory displaying live and upcoming CTF competitions via a server-side caching proxy (`CtfModule`) with time-window filters, search, and stale-cache fallback. | `abenkaro` |
| **HTTPS Proxy, CI & Legal Pages** | Docker Compose stack behind NGINX TLS 1.2/1.3, GitHub Actions CI pipeline, infrastructure/migration tests, and accessible Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages. | `abenkaro`, `mhoussas`, `hfalati` |

---

## Modules

To fulfill and exceed the **14-point minimum** required by the subject (plus the **5-point maximum bonus** ceiling), we implemented **6 Major modules (12 pts)** and **7 Minor modules (7 pts)** for a total of **19 points**.

### Points Summary Table

| # | Category | Module | Level | Points | Allocation | Contributors |
| :-: | :--- | :--- | :---: | :---: | :---: | :--- |
| 1 | Web | Use a framework for both the frontend and backend | Major | 2 | Mandatory | All (`abenkaro`, `mhoussas`, `hfalati`, `zel-yama`) |
| 2 | Web | Implement real-time features using WebSockets | Major | 2 | Mandatory | `mhoussas`, `abenkaro`, `zel-yama` |
| 3 | Web | Allow users to interact with other users (Chat, Profile, Friends) | Major | 2 | Mandatory | `mhoussas`, `zel-yama` |
| 4 | User Management | Standard user management and authentication | Major | 2 | Mandatory | `abenkaro`, `zel-yama`, `mhoussas` |
| 5 | User Management | Advanced permissions system (CRUD & Roles) | Major | 2 | Mandatory | `hfalati`, `abenkaro` |
| 6 | User Management | An organization system (CTF Teams) | Major | 2 | Mandatory | `zel-yama`, `hfalati` |
| 7 | Web | Use an ORM for the database (Prisma) | Minor | 1 | Mandatory | All (`abenkaro`, `mhoussas`, `hfalati`, `zel-yama`) |
| 8 | User Management | Remote authentication with OAuth 2.0 (GitHub) | Minor | 1 | Mandatory | `abenkaro` |
| 9 | User Management | Complete 2FA (Two-Factor Authentication) system | Minor | 1 | Bonus (+1) | `abenkaro` |
| 10 | Web | Complete notification system for create/update/delete actions | Minor | 1 | Bonus (+1) | `abenkaro`, `zel-yama` |
| 11 | Web | Advanced search with filters, sorting, and pagination | Minor | 1 | Bonus (+1) | `hfalati`, `zel-yama` |
| 12 | Web | Server-Side Rendering (SSR) for performance and SEO | Minor | 1 | Bonus (+1) | `abenkaro`, `hfalati` |
| 13 | Web | Custom-made design system with reusable components (10+) | Minor | 1 | Bonus (+1) | `hfalati`, `abenkaro`, `zel-yama` |
| | | **Mandatory Points: 14 pts \| Bonus Points: +5 pts** | **Total** | **19 pts** | | |

---

### Detailed Module Justifications & Implementations

#### 1. Web — Use a Framework for Both the Frontend and Backend (Major — 2 pts)
- **Justification**: Building a multi-user social platform with SSR, protected routes, REST APIs, and WebSockets requires structured conventions, routing, dependency injection, and validation rather than ad-hoc scripts.
- **Implementation**: Next.js 16 (App Router + React 19) powers `apps/web` with file-based routing, layouts, and server/client component boundaries; NestJS 12 powers `apps/api` with modular controllers, services, Passport guards, pipes, and WebSocket gateways.
- **Team Members**: `abenkaro`, `mhoussas`, `hfalati`, `zel-yama`.

#### 2. Web — Implement Real-Time Features Using WebSockets (Major — 2 pts)
- **Justification**: Instant messaging, live online status, and immediate notification alerts are essential for an active cybersecurity community and CTF team coordination.
- **Implementation**: Built on `Socket.IO` via `SocketGateway` (`apps/api/src/websocket/`) and `ChatGateway` (`apps/api/src/chat/chat.gateway.ts`), proxied over TLS at `/socket.io/`. Handshakes verify the `access_token` JWT (rejecting banned users and partial 2FA tokens). Multi-tab connections are tracked per `userId` in a `Map<string, Set<string>>` with race-safe reconnect checks, broadcasting room-scoped events (`message.created`, `conversation.read`, `friends.presence.changed`, `notifications.changed`).
- **Team Members**: `mhoussas`, `abenkaro`, `zel-yama`.

#### 3. Web — Allow Users to Interact with Other Users (Major — 2 pts)
- **Justification**: Peer-to-peer interaction is the core social pillar of Ring Zero, enabling researchers to network, vet teammates, and discuss challenges privately.
- **Implementation**: Combines three integrated subsystems: (1) **Direct Chat** (`/chat` + `ChatModule`) with persistent message history, idempotent `clientMessageId` delivery, and read states; (2) **User Profiles** (`/profile` and `/profile/[username]` + `ProfileModule`) exposing bio, skills, tools, and authored posts; and (3) **Friends System** (`/friends` + `FriendsModule`) supporting friend requests, removals, and bidirectional block enforcement.
- **Team Members**: `mhoussas`, `zel-yama`.

#### 4. User Management — Standard User Management and Authentication (Major — 2 pts)
- **Justification**: Every user needs a secure identity, customizable profile, avatar, and friend network with real-time presence visibility.
- **Implementation**: `AuthModule` handles registration, `bcrypt` hashing, email verification, password reset, and `httpOnly` cookie sessions with automatic 401 refresh in `apiFetch()`. `ProfileModule` and `AvatarModule` provide profile editing (`/profile/settings`) and validated avatar uploads (`POST /avatar`, `DELETE /avatar/me`) with initials/default fallbacks, while `FriendsModule` + `SocketGateway` surface live online badges.
- **Team Members**: `abenkaro`, `zel-yama`, `mhoussas`.

#### 5. User Management — Advanced Permissions System (Major — 2 pts)
- **Justification**: Public community platforms require staff moderation and administrative user lifecycle controls without exposing destructive actions to regular members.
- **Implementation**: `AdminModule` (`apps/api/src/admin/`) defines three global roles (`USER`, `MODERATOR`, `ADMIN`) mapped to 13 fine-grained permissions (`Permission` enum) enforced by `@RequirePermissions()` and `AdminPermissionsGuard`, plus hierarchical rank policies (`assertCanManage`). Staff access a role-aware `/admin` console featuring platform stats, `/admin/users` CRUD + banning (which revokes sessions and disconnects active sockets), and `/admin/roles` matrix inspection, while moderators also gain inline post and team moderation capabilities.
- **Team Members**: `hfalati`, `abenkaro`.

#### 6. User Management — An Organization System (Major — 2 pts)
- **Justification**: CTF competitions are played in teams; modeling **CTF Teams** as full organizations lets users recruit specialists, manage leadership hierarchies, and publish under a shared banner.
- **Implementation**: `TeamModule`, `TeamInviteModule`, and `TeamJoinModule` (`apps/api/src/team*`) paired with `/team`, `/team/create`, `/team/invitations`, `/team/[teamId]`, and `/team/[teamId]/settings`. Supports creating, editing, and deleting teams, inviting users, submitting/answering join requests, removing members, managing organization roles (`OWNER`, `ADMIN`, `USER`) with ownership transfer, uploading team avatars, and creating/editing/deleting team posts.
- **Team Members**: `zel-yama`, `hfalati`.

#### 7. Web — Use an ORM for the Database (Minor — 1 pt)
- **Justification**: Prevents SQL injection, guarantees type alignment between PostgreSQL tables and TypeScript services, and makes schema evolution reproducible across teammates.
- **Implementation**: Prisma ORM v6 with multi-file domain schemas (`apps/api/prisma/schema/*.prisma`), transactional queries (`prisma.$transaction`), deterministic seeding (`prisma/seed.ts`), and automated PGlite SQL migration verification (`apps/api/test/migrations.test.mjs`).
- **Team Members**: `abenkaro`, `mhoussas`, `hfalati`, `zel-yama`.

#### 8. User Management — Remote Authentication with OAuth 2.0 (Minor — 1 pt)
- **Justification**: GitHub is the primary identity provider used by developers and security researchers, reducing signup friction while preserving account security.
- **Implementation**: Implemented via `passport-github2` (`GET /auth/github` and `GET /auth/github/callback`) with state verification, `OAuthAccount` database linking, automatic profile initialization, ban checks, and full compatibility with 2FA challenges.
- **Team Members**: `abenkaro`.

#### 9. User Management — Complete 2FA System (Minor — 1 pt, Bonus)
- **Justification**: Security-focused users expect strong multi-factor protection against credential stuffing and session theft.
- **Implementation**: `TwoFactorService` (`apps/api/src/auth/two-factor.service.ts`) implements RFC 6238 TOTP via `otplib` and `qrcode`, encrypts secrets with AES-256-GCM, prevents TOTP replay (`twoFactorLastUsedStep`), enforces brute-force rate limits and 15-minute lockouts using PostgreSQL `SELECT ... FOR UPDATE` row locks, issues 8 HMAC-SHA256 hashed recovery codes, and provides full UI flows in `/login` and `/profile/settings`.
- **Team Members**: `abenkaro`.

#### 10. Web — Complete Notification System for Create, Update, and Delete Actions (Minor — 1 pt, Bonus)
- **Justification**: Users need immediate visual confirmation of their own mutations as well as persistent, cross-session awareness when peers interact with their content, friendships, or teams.
- **Implementation**: Dual-layer architecture: (1) `NotificationsService.withNotification()` atomically persists `Notification` records inside the same database transaction as domain writes and pushes a `notifications.changed` WebSocket signal to update `<NotificationBell>` in real time; and (2) `withMutationToast()` (`Sonner`) provides consistent feedback across create, update, and delete actions throughout authentication, profiles, posts, comments, likes, friends, chat, teams, and admin moderation.
- **Team Members**: `abenkaro`, `zel-yama`.

#### 11. Web — Advanced Search with Filters, Sorting, and Pagination (Minor — 1 pt, Bonus)
- **Justification**: As writeups, users, and teams grow, chronological feeds alone become insufficient to locate specific security topics, teammates, or active CTF squads.
- **Implementation**: `SearchModule` (`GET /search`, `GET /search/users`, `GET /search/teams`) and `/search` UI supporting case-insensitive search across content, usernames, names, and team names, filtered by category slug, post source (`all`, `user`, `team`), and image presence (`hasImage`), sorted by `newest`, `oldest`, `liked`, or `commented`, with full server-side pagination metadata and `<SearchPagination>` controls.
- **Team Members**: `hfalati`, `zel-yama`.

#### 12. Web — Server-Side Rendering (SSR) for Improved Performance and SEO (Minor — 1 pt, Bonus)
- **Justification**: Improves initial paint performance, eliminates unauthenticated UI flashes on protected routes, and provides crawlable metadata on public landing and legal pages.
- **Implementation**: Next.js 16 Server Components render the landing page (`/`), legal pages (`/privacy`, `/terms`), and protected route-group layouts (`app/(community)/layout.tsx`, `app/admin/layout.tsx`), validating cookies server-side against `API_INTERNAL_URL` (`http://api:3001`) before streaming hydrated user state to `RealtimeProvider`.
- **Team Members**: `abenkaro`, `hfalati`.

#### 13. Web — Custom-Made Design System with Reusable Components (Minor — 1 pt, Bonus)
- **Justification**: Ensures visual consistency, keyboard/screen-reader accessibility, and rapid feature development across 20+ pages created by four developers.
- **Implementation**: Custom dark/crimson OKLCH theme tokens and typography in `apps/web/app/globals.css` paired with **25+ reusable components** in `apps/web/components/ui/` (`Button`, `Card`, `Badge`, `Input`, `InputGroup`, `Textarea`, `Label`, `Field`, `Select`, `Tabs`, `Dialog`, `AlertDialog`, `Sheet`, `Popover`, `Command`, `Table`, `Avatar`, `Alert`, `Empty`, `Skeleton`, `Separator`, `Spinner`, `BorderBeam`, `PostCard`, `TeamPostCard`, `AppSidebar`).
- **Team Members**: `hfalati`, `abenkaro`, `zel-yama`.

---

## Individual Contributions

### `abenkaro` (Aymane Benkaroum) — Technical Lead / Architect & Developer
- **Contributions**:
  - Architected the `pnpm` workspace monorepo, non-root layer-cached `Dockerfile`s, `compose.yaml`, NGINX TLS 1.2/1.3 reverse proxy (`infra/nginx`), GitHub Actions CI pipeline, and infrastructure/migration test suites.
  - Built `AuthModule` (email/password auth, SMTP verification & password reset via `MailModule`, SHA-256 hashed rotating refresh tokens, GitHub OAuth 2.0, and complete TOTP 2FA with recovery codes).
  - Decoupled `SocketGateway`, built `NotificationsModule` + `<NotificationBell>` + Sonner mutation helpers, implemented `CtfModule` + `/ctfs`, and authored the landing page, Privacy Policy, and Terms of Service.
- **Challenges & Solutions**:
  - *Refresh Token Length & Cookie Routing*: `bcrypt` truncates inputs above 72 bytes, which is unsafe for long JWT refresh tokens, and NGINX path stripping (`/api/*` -> `/*`) caused cookie path mismatches. Solved by hashing refresh tokens with SHA-256 and configuring `proxy_cookie_path /auth /api/auth` in NGINX.
  - *2FA Brute-Force Race Conditions*: Concurrent verification requests could bypass attempt counters or roll back lockout timestamps when throwing NestJS exceptions inside transactions. Solved by locking the user row with `SELECT ... FOR UPDATE` and returning typed `Outcome<T>` values so lockout state commits cleanly before throwing HTTP 429/401.

### `mhoussas` (Mohamed Houssas) — Project Manager (PM) & Developer
- **Contributions**:
  - Coordinated team meetings, task distribution, branch integration, and Makefile developer workflows.
  - Designed and built the end-to-end **Real-Time Chat** (`ChatModule`, `ChatController`, `ChatService`, `ChatGateway`, Prisma chat models, `<ChatShell>`, `<ConversationList>`, `<ConversationPanel>`, `<MessageHistory>`, `<NewChatSheet>`, and `useChat*` state/realtime hooks).
  - Implemented the **Friends & Blocking System** (`FriendsModule` backend & `/friends` UI) and **Live Presence Tracking** across `SocketGateway`, friends lists, and chat headers.
- **Challenges & Solutions**:
  - *Duplicate Direct Threads & Multi-Tab Presence Races*: Rapidly starting a chat from two tabs could create duplicate conversations, and refreshing a page triggered a brief disconnect that raced the new connection's database lookup. Solved by enforcing a canonical ordered `@@unique([directUserLowId, directUserHighId])` constraint in PostgreSQL and re-verifying `isUserOnline(userId)` after async friend lookups before broadcasting presence changes.

### `hfalati` (Hamza Falati) — Product Owner (PO) & Developer
- **Contributions**:
  - Defined Ring Zero's feature scope, category taxonomy, and moderation model, and set up Husky + Commitlint conventional commit enforcement.
  - Built the **Community Feed & Content Engine** (`CategoriesModule`, `PostsModule`, `FeedModule`, `LikeModule`, `CommentsModule`, per-user scoped image uploads, `/dashboard`, post detail pages, `<PostCard>`, and `<CreatePost>`).
  - Implemented **Advanced Search** (`SearchModule` & `/search` across posts, people, and teams) and the **Role-Aware Admin Console** (`AdminModule`, 13-permission RBAC policy engine, `/admin`, `/admin/users`, `/admin/roles`), and led the dark gray/crimson UI restyling.
- **Challenges & Solutions**:
  - *Scoped Upload Security & Role Hierarchy*: Storing post images in a flat directory risked path collisions or unauthorized deletion, and staff moderation needed strict hierarchy boundaries. Solved by scoping uploads into per-user directories (`uploads/posts/<userId>/`), cleaning up files on post deletion, and enforcing `ROLE_RANK[actor] > ROLE_RANK[target]` checks on every admin mutation.

### `zel-yama` (Zakaria El Yamani) — Developer
- **Contributions**:
  - Built the **User Profile & Settings** ecosystem (`ProfileModule`, `/profile`, `/profile/[username]`, `inviteFeat`, `/profile/settings` with Zod validation, tag editors, timezone detection, and `<DangerZone>` account deletion).
  - Built `AvatarModule` for validated user and team avatar uploads, serving, and deletion.
  - Built the complete **CTF Teams (Organization) System** (`TeamModule`, `TeamInviteModule`, `TeamJoinModule`, `/team` directory, `/team/create`, `/team/invitations`, `/team/[teamId]`, `/team/[teamId]/settings`, role management, ownership transfer, team posts UI, and real-time team member updates).
- **Challenges & Solutions**:
  - *Complex Multi-Role Team State & Code Reuse*: Team pages had to adapt dynamically across owners, team admins, members, global moderators, and visitors while sharing forms between creation and settings. Solved by centralizing role resolution in `getTeamRole()`, unifying create/edit logic into a single Zod-validated `<TeamForm>`, and eliminating duplicate fetches via `AbortController` and `useCurrentUser()`.

---

## Resources

### Technical Documentation & Classic References

- **Frameworks & Core Stack**:
  - [Next.js App Router Documentation](https://nextjs.org/docs/app) & [React 19 Documentation](https://react.dev/)
  - [NestJS Documentation](https://docs.nestjs.com/) (Modules, Guards, Pipes, WebSockets, Throttler)
  - [Prisma ORM Documentation](https://www.prisma.io/docs) & [PostgreSQL 17 Manual](https://www.postgresql.org/docs/17/)
  - [Socket.IO v4 Documentation](https://socket.io/docs/v4/)
- **Authentication, Cryptography & Security**:
  - [RFC 6238 — TOTP: Time-Based One-Time Password Algorithm](https://datatracker.ietf.org/doc/html/rfc6238)
  - [RFC 6749 — The OAuth 2.0 Authorization Framework](https://datatracker.ietf.org/doc/html/rfc6749) & [GitHub OAuth Apps Docs](https://docs.github.com/en/apps/oauth-apps)
  - [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) & [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- **UI, Infrastructure & External APIs**:
  - [Tailwind CSS v4 Documentation](https://tailwindcss.com/docs) & [shadcn/ui Documentation](https://ui.shadcn.com/docs)
  - [NGINX HTTPS & WebSocket Proxying Guide](https://nginx.org/en/docs/http/websocket.html)
  - [CTFtime Public API Documentation](https://ctftime.org/api/)

### How AI Was Used

In accordance with the 42 curriculum AI guidelines, AI assistants (GitHub Copilot, ChatGPT, Claude, and Gemini/Antigravity) were used strictly as **supportive learning, productivity, and review tools**—never as a substitute for team understanding:

1. **Architecture Brainstorming & Security Review**: Querying trade-offs around `httpOnly` cookie scoping behind an NGINX reverse proxy, TOTP secret encryption (AES-256-GCM), and PostgreSQL transaction isolation for 2FA lockouts and direct-conversation uniqueness.
2. **Debugging & Refactoring Boilerplate**: Assisting in diagnosing TypeScript/ESM configuration issues in Jest, consolidating duplicated React form state into shared hooks (`useProfileForm`, `TeamForm`), and cleaning up Tailwind CSS v4 styling utilities.
3. **Test Scaffolding**: Drafting edge-case test cases for unit specs (`auth`, `two-factor`, `notifications`), PGlite SQL migration checks (`migrations.test.mjs`), and Docker/NGINX configuration assertions (`tests/infra.test.mjs`).
4. **Documentation & README Structuring**: Structuring internal developer guides (`FRONTEND_PROFILE_TEAM_GUIDE.md`) and formatting this `README.md` against the `ft_transcendence` specification.

Every AI-assisted snippet or suggestion was manually reviewed, tested, and discussed through peer Pull Request reviews so that all four team members fully understand and can explain their code and architectural decisions during evaluation.
