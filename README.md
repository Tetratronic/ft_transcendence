*This project has been created as part of the 42 curriculum by abenkaro, mhoussas, hfalati, zel-yama.*

# Ring Zero

## Description

**Ring Zero** is a self-hosted social and collaboration platform for Capture the Flag (CTF) players. Its goal is to bring competition discovery, technical writeups, team recruitment, and real-time player coordination into a single HTTPS web application.

Key features:
- **Community feed & writeups**: Categorized posts (`CTF`, `News`, `Learning`, `General`, `Team`), image uploads, likes, comments, and linkified URLs.
- **CTF teams (organizations)**: Team creation, roles (`OWNER`, `ADMIN`, `USER`), invitations, join requests, ownership transfer, avatars, and team posts.
- **Real-time direct chat & social graph**: Instant 1-on-1 messaging over WebSockets, unread counters, friend requests, user blocking, and live online presence.
- **Authentication & security**: Email/password accounts with verification and password recovery, GitHub OAuth 2.0, `httpOnly` rotating JWT/refresh cookies, and TOTP 2FA with recovery codes.
- **Search, moderation & CTF calendar**: Multi-entity search with filters, sorting, and pagination; role-based staff tools (`ADMIN`, `MODERATOR`); cached CTFtime competition listings; and accessible Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages.

## Instructions

### Prerequisites

- **Containerized deployment (recommended)**: Docker Engine `>= 24.0`, Docker Compose `v2`, a Linux shell with GNU `sed` and OpenSSL, and the latest stable **Google Chrome** (also tested in Microsoft Edge and Firefox). Default host ports: `8443` (HTTPS), `5432` (PostgreSQL, loopback only), `8025` (Mailpit web inbox), and `1025` (Mailpit SMTP).
- **Local development checks (optional)**: Node.js `24` and pnpm `12.15.0`.

### Configure a fresh checkout

From the repository root, run the following once to create a private, git-ignored `.env` file from `.env.example`. The generated admin password is saved in `.env` under `ADMIN_PASSWORD`.

```bash
(umask 077 && cp .env.example .env)
sed -i \
  -e "s/^POSTGRES_PASSWORD=$/POSTGRES_PASSWORD=$(openssl rand -hex 16)/" \
  -e "s/^JWT_ACCESS_SECRET=$/JWT_ACCESS_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^JWT_REFRESH_SECRET=$/JWT_REFRESH_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^TWO_FACTOR_ENCRYPTION_KEY=$/TWO_FACTOR_ENCRYPTION_KEY=$(openssl rand -hex 32)/" \
  -e 's/^ADMIN_EMAIL=$/ADMIN_EMAIL=admin@example.test/' \
  -e "s/^ADMIN_PASSWORD=$/ADMIN_PASSWORD=$(openssl rand -hex 16)/" \
  -e 's/^GITHUB_CLIENT_ID=$/GITHUB_CLIENT_ID=placeholder/' \
  -e 's/^GITHUB_CLIENT_SECRET=$/GITHUB_CLIENT_SECRET=placeholder/' .env
```

For GitHub sign-in, replace both placeholders with credentials from a GitHub OAuth App configured with homepage `https://localhost:8443` and authorization callback `https://localhost:8443/api/auth/github/callback`. The placeholders are sufficient for the email/password walkthrough. The default SMTP settings deliver verification and password-reset emails to Mailpit.

### Start and sign in

```bash
docker compose up --build -d
```

Compose starts PostgreSQL and Mailpit, applies Prisma migrations, seeds the five post categories and the configured admin account, and starts the NestJS API, Next.js web server, and NGINX HTTPS proxy. Check readiness with `docker compose ps`; if a service stops, inspect `docker compose logs postgres api web proxy`.

1. Open [Ring Zero](https://localhost:8443) and accept the local self-signed certificate. The landing page, auth pages, and navigation link to the [Privacy Policy](https://localhost:8443/privacy) and [Terms of Service](https://localhost:8443/terms).
2. Register a member, open the verification link in [Mailpit](http://localhost:8025), and sign in. Repeat in a separate browser profile with a second email and username to test chat, invitations, and live presence.
3. For moderation and role management, sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`, then open `/dashboard/admin/users` to create a `MODERATOR` account. Keep `ADMIN_EMAIL` and `ADMIN_PASSWORD` consistent across restarts because startup seeding reapplies them.
4. Stop the stack with `docker compose down` (named volumes retain the database, uploaded files, and TLS certificates; pass `-v` to wipe them).

For local test and build checks, run `pnpm install --frozen-lockfile` from the repository root, then `pnpm test` (infrastructure, API, PGlite SQL migration, and web tests) or `pnpm build`.

## Team Information

| Login | Assigned Role(s) | Responsibilities |
|---|---|---|
| `abenkaro` | Technical Lead / Architect & Developer | Monorepo architecture, authentication, OAuth 2.0, 2FA, notifications, CTFtime integration, Docker/NGINX HTTPS deployment, and CI |
| `mhoussas` | Project Manager (PM) & Developer | Planning, team coordination, real-time WebSocket chat, live user presence, and friends/blocking lifecycle |
| `hfalati` | Product Owner (PO) & Developer | Product backlog, community feed, posts/likes/comments, post image uploads, advanced search, and role-based moderation tools |
| `zel-yama` | Developer | User profiles, account settings, avatar upload pipeline, and CTF teams (directory, invitations, join requests, roles, and team posts) |

## Project Management

Each team member owned end-to-end feature verticals across the Next.js UI, NestJS API, and Prisma schema. We tracked tasks in GitHub Issues, developed on scoped feature branches merged via peer-reviewed pull requests, and enforced Conventional Commits (Husky + Commitlint) alongside automated GitHub Actions CI checks. In-person campus meetings and a team Discord server were used to coordinate API contracts, schema changes, and integration milestones.

## Technical Stack

- **Frontend (`apps/web`)**: **Next.js 16 (App Router)**, **React 19**, **TypeScript 5**, **Tailwind CSS v4**, `shadcn/ui`, `react-hook-form`, **Zod v4**, `socket.io-client`, and `sonner`. Chosen for structured file-based routing, server-side session gating, responsive utility styling, and schema-driven client validation.
- **Backend (`apps/api`)**: **NestJS 12 (Express)**, **TypeScript 5**, **Passport.js** (`passport-jwt`, `passport-github2`), `bcrypt`, `otplib`, `qrcode`, `class-validator`, `helmet`, `@nestjs/throttler`, `multer`, `nodemailer`, and **Socket.IO**. Chosen for modular dependency injection, declarative guards/DTO validation, and authenticated WebSocket gateways.
- **Database (`PostgreSQL 17` + `Prisma ORM 6`)**: Chosen over a document store because Ring Zero's core invariants—friendships, blocks, team roles, unique direct-conversation pairs, cascading deletes, and transactional row locks (`SELECT ... FOR UPDATE`) for single-use 2FA codes—depend on strict relational integrity and ACID transactions. Prisma keeps TypeScript services aligned with versioned SQL migrations.
- **Infrastructure (`Docker Compose` + `NGINX` + `Mailpit`)**: Putting Next.js, NestJS (`/api/*`), and Socket.IO (`/socket.io/*`) behind a single NGINX TLS 1.2/1.3 reverse proxy gives one HTTPS origin so `httpOnly` `SameSite=Lax` cookies and WSS upgrades work cleanly without cross-origin credential exposure.

## Database Schema

The [Prisma schemas](apps/api/prisma/schema) define 19 relational models across six domain files (`user.prisma`, `social.prisma`, `team.prisma`, `post.prisma`, `chat.prisma`, `notification.prisma`). Primary keys and foreign keys use `String` (CUID).

| Domain | Models, key fields, data types, and relationships |
|---|---|
| **Accounts** | `User` (`id`, unique `email`/`username` `String`, `passwordHash` `String?`, `role` `GlobalRole` enum, `emailVerified`/`twoFactorEnabled` `Boolean`, `twoFactorRecoveryCodeHashes` `String[]`). Has 1:1 `userProfile` (`name`, `bio`, `imageUrl`, `country` `String?`, `skills`/`interests`/`tools` `String[]`, `level` `HackerLevel` enum), 1:N `OAuthAccount` (unique `[provider, providerAccountId]`), and 1:N `RefreshToken` (`tokenHash` unique `String`, `expiresAt` `DateTime`). |
| **Social** | `Friendship` (`requesterId`, `addresseeId`, `status` `FriendshipStatus` enum, unique `[requesterId, addresseeId]`); `Block` (`blockerId`, `blockedId`, unique `[blockerId, blockedId]`). Both cascade on user deletion. |
| **Teams** | `Teams` (`name`, unique `slug`, `bio` `String`, `category` `String[]`, `status` `Boolean`, `Owner_id` FK -> `User`). Has 1:N `TeamMember` (`role` `Role` enum, unique `[User_id, team_id]`), `TeamInvitation`, and `TeamJoin` (`status` `RequestType` enum, `expireDate` `DateTime`). |
| **Content** | `Category` (unique `slug` `String`, 1:N `Post`); `Post` (`content` `String`, `imageUrl` `String?`, `authorId`, `categoryId`, optional `teamId`); `Like` (unique `[userId, postId]`); `Comment` (`content` `String`, `authorId`, `postId`). |
| **Chat** | `Conversation` (`type` `ConversationType` enum, unique `[directUserLowId, directUserHighId]`, `lastMessageAt` `DateTime?`); `ConversationParticipant` (`role` enum, `lastReadMessageId` FK -> `Message`, unique `[conversationId, userId]`); `Message` (`content` `String?`, `clientMessageId` `String?`, `createdAt` `DateTime`); `MessageReadState` (`messageId`, `userId`, `readAt` `DateTime`, defined in schema for per-message read records). |
| **Notifications** | `Notification` (`recipientId`, `actorId`, `likedPostId` `String?`, `text`, `href` `String`, `read` `Boolean`, `createdAt` `DateTime`; unique `[recipientId, actorId, likedPostId]` deduplicates repeated post likes). |

## Features List

| Feature | Description | Team Member(s) |
|---|---|---|
| **Email & Password Authentication** | Registration, `bcrypt` hashing, SMTP email verification, login/logout, password recovery, and `httpOnly` rotating JWT/refresh cookie sessions. | `abenkaro` |
| **GitHub OAuth 2.0** | Sign in with GitHub (`passport-github2`) with HMAC state verification, `OAuthAccount` linking, automatic profile setup, and 2FA challenge support. | `abenkaro` |
| **Two-Factor Authentication (2FA)** | TOTP setup via QR code or manual key, AES-256-GCM secret encryption, 8 single-use hashed recovery codes, and row-locked challenge verification. | `abenkaro` |
| **User Profiles & Avatar Uploads** | Personal (`/profile`), public (`/profile/[username]`), and settings (`/profile/settings`) pages with skills/tools tags, social links, magic-byte-validated avatar uploads, default initials fallback, and account deletion. | `zel-yama` |
| **Friends & User Blocking** | Send, accept, cancel, and decline friend requests, remove friends, view live online status, and block/unblock users (enforced in chat and requests). | `mhoussas`, `zel-yama` |
| **Real-Time Direct Chat** | Authenticated 1-on-1 Socket.IO messaging with persistent history, deduplicated direct conversations, per-conversation unread counts and read tracking, and live participant presence. | `mhoussas` |
| **Community Feed, Likes & Comments** | Categorized feed (`/dashboard`) with pagination, post creation/editing/deletion, per-user scoped post image uploads, likes, and post detail comments. | `hfalati` |
| **CTF Teams (Organizations)** | Browse and create teams, manage settings and team avatars, send/cancel/accept invitations, review join requests, assign `OWNER`/`ADMIN`/`USER` roles, transfer ownership, and publish team posts. | `zel-yama`, `hfalati` |
| **Advanced Search** | Dedicated `/search` view across posts, people, and teams with category, source (`all`/`user`/`team`), and `hasImage` filters, 4 sort modes (`newest`, `oldest`, `liked`, `commented`), and pagination. | `hfalati`, `zel-yama` |
| **Role-Based Admin Console** | Staff page at `/dashboard/admin/users`: `ADMIN` creates/edits/deletes users and assigns roles; `MODERATOR` views accounts and moderates posts and teams. | `hfalati`, `abenkaro` |
| **Real-Time Notification System** | Transactional persistent notifications pushed over WebSockets to `<NotificationBell>` paired with `sonner` mutation toasts. | `abenkaro`, `zel-yama` |
| **CTFtime Events Hub & Legal Pages** | Cached `/ctfs` competition directory with time-window/status filters and stale-cache fallback; accessible `/privacy` and `/terms` pages behind NGINX HTTPS. | `abenkaro` |

## Modules

**Point calculation**: **6 Major modules (12 pts) + 6 Minor modules (6 pts) = 18 points claimed.** Subject v21.2 requires **14 validated points**; validating all 12 modules yields **+4 bonus points** (max +5). Chrome compatibility is mandatory; Microsoft Edge and Firefox together form one *Support for additional browsers* minor module.

| Category | Module | Level | Pts | Justification | Implementation & demo | Contributors |
|---|---|---|---:|---|---|---|
| Web | Frontend and backend frameworks | Major | 2 | Separate interactive UI routing from structured API guards, DTOs, and WebSockets. | Next.js renders the feed and pages; NestJS handles API persistence. Publish a writeup and reload to verify persistence. | All four |
| Web | Real-time features using WebSockets | Major | 2 | Deliver chat messages, online presence, and alerts without polling. | Authenticated `Socket.IO` gateways (`SocketGateway`, `ChatGateway`) track multi-tab sockets per user. Open two sessions, send a DM, and close/reopen one session to see live presence change. | `mhoussas`, `abenkaro`, `zel-yama` |
| Web | Allow users to interact with other users | Major | 2 | Core social layer for connecting players and discussing CTF challenges. | Integrates `/profile/[username]`, `/friends` (requests, removal, blocking), and `/chat` (direct messaging). Visit a profile, add/accept a friend, exchange messages, and remove or block the friend. | `mhoussas`, `zel-yama` |
| User Management | Standard user management and authentication | Major | 2 | Give every player a verified account, editable profile, avatar, and live friend list. | `AuthModule`, `ProfileModule`, `AvatarModule`, and `FriendsModule`. Register, verify via Mailpit, edit profile, upload an avatar, check the public profile, and test password reset. | `abenkaro`, `zel-yama`, `mhoussas` |
| User Management | Advanced permissions system | Major | 2 | Protect user lifecycle controls and community moderation by global role. | `AdminModule` and live DB role checks across posts, comments, and teams. Sign in as `ADMIN` at `/dashboard/admin/users` to create/edit/delete users and assign roles; compare `ADMIN`, `MODERATOR`, and `USER` views. | `hfalati`, `abenkaro` |
| User Management | An organization system | Major | 2 | Model CTF squads with shared identity, recruitment, and permissions. | `TeamModule`, `TeamInviteModule`, `TeamJoinModule`, and `/team/*` pages. Create a team, invite a member or approve a join request, edit team details, publish/update a team post, remove a member, and delete the team. | `zel-yama`, `hfalati` |
| Web | Use an ORM for the database | Minor | 1 | Enforce type-safe queries, parameterized SQL, and reproducible migrations. | Prisma ORM 6 with multi-file schemas, interactive transactions, seeding, and PGlite migration tests (`apps/api/test/migrations.test.mjs`). | All four |
| User Management | Remote authentication with OAuth 2.0 | Minor | 1 | Reduce signup friction for developers already using GitHub. | `passport-github2` (`/auth/github`, `/auth/github/callback`) with HMAC state cookie, `OAuthAccount` linking, and 2FA enforcement. Sign in via GitHub and repeat to confirm account reuse. | `abenkaro` |
| User Management | Complete 2FA system | Minor | 1 | Add multi-factor protection with safe recovery against credential theft. | `TwoFactorService` with AES-256-GCM encrypted TOTP secrets, QR/manual setup, 8 single-use hashed recovery codes, and `FOR UPDATE` replay locking. Enable in `/profile/settings`, sign out, and complete the login challenge. | `abenkaro` |
| Web | Complete notification system (create/update/delete) | Minor | 1 | Keep users informed of their own mutations and peers' shared-data changes. | `NotificationsService.withNotification()` persists notices atomically and pushes `notifications.changed` to `<NotificationBell>`, paired with `withMutationToast()`. With an invitee on `/team/invitations`, send and cancel an invite to see the card disappear and notice arrive; team edits and deletions also notify members. | `abenkaro`, `zel-yama` |
| Web | Advanced search with filters, sorting, and pagination | Minor | 1 | Let members locate specific writeups, teammates, and recruiting teams as content grows. | `SearchModule` (`/search`, `/search/users`, `/search/teams`) and `/search` UI with category, source, and `hasImage` filters, 4 sort modes, and `<SearchPagination>`. | `hfalati`, `zel-yama` |
| Accessibility & i18n | Support for additional browsers | Minor | 1 | Ensure teammates on Chromium-based and Gecko browsers get consistent behavior. | Verified account, social, chat, team, moderation, search, 2FA, and mobile flows across Microsoft Edge and Firefox alongside mandatory Chrome (details below). | All four |

### Browser coverage and known limitations

A Linux evaluation run completed 21 functional checks in each of **Google Chrome 158.0.8127.107**, **Microsoft Edge 158.0.4370.45**, and **Playwright Firefox 159.0**, covering registration and email verification, two-user chat, friends, profiles, teams, moderation, search, 2FA, and mobile navigation.

- Chrome completed the run with a clean JavaScript console. In Edge, rapid sign-ins reached the per-IP login rate limit (`5 req / 60s`); retrying after the cooldown succeeded.
- Firefox logged a scroll-position warning during team creation and a script-loading warning during mobile search navigation; both flows completed normally.
- GitHub OAuth sign-in was confirmed separately; the three-browser run exercised its entry point and preceded the invitation-cancellation notification fix (covered by backend unit tests).
- Known limitations: team slugs such as `create` or `all` can collide with application/API routes; the admin UI enforces the 72-byte `bcrypt` password limit while the admin API DTO accepts up to 128 characters.

## Individual Contributions

| Member | Features & modules | Challenges and solutions |
|---|---|---|
| `abenkaro` | Auth, email verification/recovery, GitHub OAuth 2.0, TOTP 2FA, real-time notifications, CTFtime hub, legal pages, Docker/NGINX HTTPS, CI | Used a PostgreSQL `FOR UPDATE` row lock to prevent concurrent reuse of single-use 2FA codes, switched refresh-token hashing to SHA-256 to avoid `bcrypt`'s 72-byte truncation, and aligned refresh cookie paths with NGINX via `proxy_cookie_path /auth /api/auth`. |
| `mhoussas` | Real-time Socket.IO chat, conversation history, unread tracking, live presence, friends and blocking lifecycle, project coordination | Enforced a canonical ordered `@@unique([directUserLowId, directUserHighId])` constraint plus advisory locks to stop duplicate 1-on-1 conversations, and re-verified active socket counts after async friend queries to prevent multi-tab reconnect presence races. |
| `hfalati` | Community feed, categories, posts/likes/comments, post image uploads, advanced search, role-based admin/moderation tools | Scoped post image uploads into per-user directories (`uploads/posts/<userId>/`) with magic-byte checks and cleanup on deletion, and enforced live database role checks in `AdminModule` so staff mutations remain admin-only. |
| `zel-yama` | User profiles, profile settings, user/team avatar uploads, CTF teams, invitations, join requests, team roles, ownership transfer, team posts UI | Consolidated team create/edit flows into a shared Zod-validated `<TeamForm>` and centralized team role resolution in `getTeamRole()` so controls stay consistent across team views and settings. |

## Resources

- **Core stack & infrastructure**: [Next.js App Router](https://nextjs.org/docs/app), [React 19](https://react.dev/), [NestJS](https://docs.nestjs.com/), [Prisma](https://www.prisma.io/docs), [PostgreSQL 17 Manual](https://www.postgresql.org/docs/17/), [Socket.IO v4](https://socket.io/docs/v4/), [Tailwind CSS v4](https://tailwindcss.com/docs), [NGINX WebSocket Proxying](https://nginx.org/en/docs/http/websocket.html).
- **Security & external APIs**: [RFC 6238 (TOTP)](https://datatracker.ietf.org/doc/html/rfc6238), [RFC 6749 (OAuth 2.0)](https://datatracker.ietf.org/doc/html/rfc6749), [GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps), [CTFtime API](https://ctftime.org/api/).
- **AI usage**: AI assistants were used as supportive tools to review NGINX cookie path scoping and 2FA transaction concurrency, troubleshoot Jest and TypeScript ESM configuration, draft unit/migration/infrastructure tests, and edit documentation. All AI-assisted output was reviewed, tested, and verified by team members against the codebase.
