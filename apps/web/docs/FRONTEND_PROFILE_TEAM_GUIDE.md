# Frontend Guide: Technologies, `/profile`, and `/team`

This guide explains the technologies used in the `apps/web` frontend and walks through every page, component, hook, and helper used by **`/profile`** and **`/team`** in plain, beginner-friendly terms.

---

## 1. Technologies Used in the Frontend

All frontend code lives in `apps/web/`. Here is every core technology from `apps/web/package.json`, what problem it solves, and how this project uses it.

### 1.1 Next.js 16 (App Router)

Next.js is a React framework that adds routing, server-side rendering, bundling, and optimizations on top of React. This project uses the **App Router** (`apps/web/app/`).

- **File-based routing**: Folders inside `app/` automatically become URLs:
  - `app/(community)/profile/page.tsx` → `/profile`
  - `app/(community)/profile/[username]/page.tsx` → `/profile/alice` (`[username]` is a **dynamic route segment**)
  - `app/(community)/profile/settings/page.tsx` → `/profile/settings`
  - `app/(community)/team/page.tsx` → `/team`
  - `app/(community)/team/create/page.tsx` → `/team/create`
  - `app/(community)/team/invitations/page.tsx` → `/team/invitations`
  - `app/(community)/team/[teamId]/page.tsx` → `/team/cyber-wolves`
  - `app/(community)/team/[teamId]/settings/page.tsx` → `/team/cyber-wolves/settings`
- **Route Groups `(community)`**: Parentheses around a folder name group routes together without adding `(community)` to the URL. `app/(community)/layout.tsx` wraps all community pages in authentication (`requireAuthenticated()`), `<RealtimeProvider>`, and `<AppShell>` (the sidebar + header).
- **Private Folders (`_components`, `_lib`)**: Prefixing a folder with `_` tells Next.js "this is helper code, not a URL route".
- **Server Components vs. Client Components**:
  - By default, files in `app/` are **Server Components** (they run on the server and cannot use browser state/events). Example: `app/(community)/layout.tsx` checks cookies on the server and redirects unauthenticated users to `/login`.
  - Files starting with `"use client"` at the top are **Client Components** (they run in the browser and can use React hooks like `useState`, `useEffect`, click handlers, etc.).
- **Built-in Next.js utilities used here**:
  - `next/link` (`<Link href="...">`) for fast client-side navigation without full page reloads.
  - `next/navigation` (`useRouter`, `useParams`, `usePathname`) for programmatic redirects and reading URL parameters.

### 1.2 React 19

React builds the UI out of reusable JavaScript/TypeScript functions called **components**.

Key React concepts you will see across `/profile` and `/team`:

- **Props**: Inputs passed from a parent component to a child component (like function arguments).
- **State (`useState`)**: Data that changes over time (e.g., form values, loading spinners, search input). Updating state causes React to re-render the component.
- **Effects (`useEffect`)**: Side effects that run when a component mounts or when dependencies change (e.g., fetching data from the API, debouncing a search input, subscribing to WebSocket events). We always return a **cleanup function** (calling `controller.abort()` or `clearTimeout(timer)`) so old requests don't overwrite newer ones or update an unmounted page.
- **Memoization (`useMemo`, `useCallback`)**:
  - `useMemo` caches a computed value (like the browser timezone list or form validation result) so it only recalculates when inputs change.
  - `useCallback` keeps a function reference stable across renders so `useEffect` doesn't re-run unnecessarily.
- **Refs (`useRef`)**: Holds a direct reference to a DOM element (for example, clicking a hidden `<input type="file" ref={fileInput} />` when the user clicks "Upload photo").
- **`use(params)` (React 19)**: Unwraps the `params` Promise passed by Next.js 16 to dynamic route pages like `team/[teamId]/page.tsx`.

### 1.3 TypeScript 5

TypeScript adds static types to JavaScript so mistakes (typos in field names, passing `null` where a `string` is expected, missing props) are caught before the code runs.

Common patterns used in this codebase:

- **Union types**: `type TeamRole = "OWNER" | "ADMIN" | "USER"` restricts a variable to only those exact strings.
- **Generics**: `useApiResource<T>(path)` or `setField<K extends keyof TeamFormValues>(field: K, value: TeamFormValues[K])` lets one function stay type-safe for many data shapes.
- **Utility types**:
  - `Partial<Record<keyof ProfileForm, string>>` → an object where each form field may have an optional error string.
  - `Pick<TeamSummary, "name" | "slug" | ...>` → creates a smaller type using selected fields from an existing type.
- **Path aliases (`@/*`)**: Configured in `apps/web/tsconfig.json`, so `@/lib/api-client` always resolves to `apps/web/lib/api-client.ts` regardless of how deeply nested the file is.

### 1.4 Tailwind CSS v4 & Design Tokens

Tailwind CSS styles elements using small utility classes directly in `className` (e.g., `flex items-center gap-3 rounded-lg p-4`).

- **Responsive prefixes**: `sm:`, `md:`, `lg:` apply styles only above those screen widths (mobile-first design).
- **Semantic theme tokens**: Defined in `apps/web/app/globals.css` (e.g., `bg-background`, `text-muted-foreground`, `text-destructive`, `border-border`). Using theme tokens instead of hardcoded hex colors ensures light/dark themes stay consistent.
- **`cn(...)` helper (`apps/web/lib/utils.ts`)**: Cleanly combines conditional class names (for example, highlighting an "Open" badge in green vs. "Closed" in muted gray).

### 1.5 shadcn/ui & Base UI (`@base-ui/react`)

Rather than building dialogs, dropdowns, tabs, and popovers from scratch, this project uses **shadcn/ui** components in `apps/web/components/ui/` (configured in `components.json` with the `base-nova` style backed by `@base-ui/react` and `cmdk`).

UI building blocks used in `/profile` and `/team`:

- **Layout & display**: `Card`, `Badge`, `Avatar`, `Separator`, `Skeleton`, `Alert`
- **Forms & inputs**: `Button`, `Input`, `Textarea`, `Label`, `Select`, `Command` (searchable dropdown), `Popover`
- **Navigation & confirmations**: `Tabs`, `AlertDialog` (confirmation modals for deleting a profile/team or leaving a team)

### 1.6 Zod v4 (Schema Validation)

Instead of writing long manual `if/else` chains and custom email regexes, this project uses **Zod** (`zod`) to declare validation rules in one readable place.

- In `profile/_lib/profile-config.ts`, `profileFormSchema` validates name lengths, emails (`z.email()`), URLs, and tag counts/lengths.
- In `team/_lib/team-form.ts`, `teamFormSchema` validates team name, slug format, bio length, specialization count, country length, and links.
- Calling `schema.safeParse(values)` returns either `{ success: true }` or a structured list of field errors that we map directly to each input.

### 1.7 Lucide React (Icons)

`lucide-react` provides clean SVG icons as React components (e.g., `<MapPin />`, `<Clock />`, `<ExternalLink />`, `<Loader2 className="animate-spin" />`, `<Upload />`, `<Trash2 />`, `<Settings />`).

### 1.8 Sonner (Toast Notifications)

`sonner` displays non-blocking pop-up notifications in the top-right corner (`<Toaster />` is mounted once in `apps/web/app/layout.tsx`).

Our ready-made helper `withMutationToast(promise, successMessage)` in `apps/web/lib/mutation-notifications.ts` automatically shows a green success toast when an API action succeeds, or a red error toast when it fails.

### 1.9 Ready Browser & Utility APIs

- **`i18n-iso-countries`**: Supplies the complete alphabetical list of ISO countries and 2-letter codes (`"MA"` → `"Morocco"`) used in `CountrySelect`.
- **Browser `Intl` API**:
  - `Intl.supportedValuesOf("timeZone")` gives every valid IANA timezone for the profile settings dropdown without hardcoding a list.
  - `Intl.DateTimeFormat().resolvedOptions().timeZone` powers the "Detect" timezone button.
  - `new Intl.DateTimeFormat(undefined, { timeStyle: "short", timeZone }).format(new Date())` displays a member's local time on their profile.
- **Browser `URL` & `AbortController`**:
  - `new URL(value)` safely validates `http://` and `https://` links (blocking `javascript:` injection).
  - `AbortController` cancels in-flight `fetch` requests when the user navigates away or types a new search query.
- **Socket.IO (`socket.io-client`) & `RealtimeProvider`**: Maintains the live WebSocket connection and exposes both `socket` (used by `InviteList` to refresh invitations in real time) and `user` (exposed via `useCurrentUser()`).

---

## 2. Folder Structure Overview

```text
apps/web/
├── lib/
│   ├── api.ts                      # API_URL & SERVER_API_URL from env vars
│   ├── api-client.ts               # apiFetch() (cookies + auto 401 refresh) & extractApiMessage()
│   ├── display-helpers.ts          # Shared avatar URLs, flag URLs, names, initials, safe links, dates
│   ├── moderation-permissions.ts   # Global role checks (canManageTeams, canDeleteTeams, canModerateContent)
│   ├── mutation-notifications.ts   # withMutationToast() wrapper around Sonner
│   └── posts-api.ts                # Post CRUD, likes, categories, relativeTime()
├── hooks/
│   ├── use-api-resource.ts         # Reusable GET hook with loading, error, reload, AbortController
│   └── use-current-user.ts         # Reads logged-in user from RealtimeProvider (no extra /auth/me fetch)
├── components/
│   ├── profile-posts.tsx           # Posts list shown at the bottom of /profile & /profile/[username]
│   ├── invite_lists.tsx            # User's incoming team invitations list (/team/invitations)
│   ├── two-factor-settings.tsx     # 2FA card rendered on /profile/settings
│   └── ui/teamPostCard.tsx         # Post card styled for team posts
└── app/(community)/
    ├── profile/
    │   ├── _lib/
    │   │   └── profile-config.ts   # Endpoints, types, constants, normalizers, Zod validation
    │   ├── _components/
    │   │   └── ProfileView.tsx     # Shared profile UI + skeleton + error/not-found cards
    │   ├── page.tsx                # /profile (your own profile)
    │   ├── [username]/
    │   │   ├── page.tsx            # /profile/[username] (public profile)
    │   │   └── inviteFeat.tsx      # Add/Accept friend button on public profiles
    │   └── settings/
    │       ├── page.tsx            # /profile/settings
    │       ├── use-profile-form.ts # Custom hook for loading, editing, saving, photo upload/delete
    │       ├── form-parts.tsx      # Field, TextField, and TagInput building blocks
    │       └── DangerZone.tsx      # Account/profile deletion confirmation card
    └── team/
        ├── _lib/
        │   ├── types.ts            # All Team, Member, Request, Invitation, and TeamPost types
        │   ├── team-api.ts         # Single API module for every team/member/invite/join endpoint
        │   ├── team-form.ts        # Form defaults, limits, slugify, payload builder, Zod validation
        │   └── get-role.ts         # Computes viewer role ("admin" | "member" | "visitor")
        ├── _components/
        │   └── TeamForm.tsx        # Shared Create & Edit team form
        ├── components/
        │   ├── TeamCard.tsx        # Team card in the /team directory grid
        │   ├── checkboxChoices.tsx # Searchable multi-select for cybersecurity specializations
        │   ├── countrySelection.tsx# Searchable country selector with flag emojis
        │   └── selectOptions.tsx   # Open / Closed recruitment status dropdown
        ├── page.tsx                # /team (browse, filter, and search teams)
        ├── create/page.tsx         # /team/create (thin wrapper around TeamForm)
        ├── invitations/page.tsx    # /team/invitations (your received team invitations)
        └── [teamId]/
            ├── page.tsx            # /team/[teamId] (loads team + members, handles 401/404)
            ├── TeamProfile.tsx     # Role-based layout for tabs, info, actions, and posts
            ├── _components/
            │   ├── team-header.tsx # Top card: avatar, name, tagline, flag, categories
            │   ├── team-actions.tsx# Role actions: Settings, Leave team, Request to join
            │   ├── team-info.tsx   # About card: bio, ranking, count, status, date, links
            │   ├── member-list.tsx # Public list of team members linking to their profiles
            │   ├── post-form.tsx   # Form for members/admins to publish a post in the team
            │   ├── join-requests.tsx   # Admin tab: accept/reject incoming join requests
            │   ├── invite-request.tsx  # Admin tab: view/cancel pending outgoing invitations
            │   └── TeamPosts.tsx   # Paginated feed of posts belonging to the team
            └── settings/
                ├── page.tsx        # /team/[teamId]/settings (permission-guarded management page)
                ├── _lib/
                │   └── useTeamSettings.ts  # Loads team + members alongside useCurrentUser()
                └── _components/
                    ├── InviteUsers.tsx     # Search users & send invitations
                    ├── MembersList.tsx     # List members with role-based Remove button
                    ├── MemberStatus.tsx    # Owner-only role promotion/demotion & ownership transfer
                    ├── DangerZone.tsx      # Delete team confirmation dialog
                    ├── LeaveTeam.tsx       # Non-owner admin "Leave team" card
                    └── UserAvatar.tsx      # Compact avatar with initials fallback
```

---

## 3. Shared Utilities & Hooks Explained

### `apps/web/lib/api-client.ts`
- **`apiFetch(path, options)`**: Wraps the browser's `fetch()` to:
  1. Prefix relative paths (like `"/profile/me"`) with `API_URL`.
  2. Automatically attach `credentials: "include"` (HTTP-only auth cookies) and `cache: "no-store"`.
  3. Automatically call `/auth/refresh` and retry the request once if the server returns `401 Unauthorized`.
- **`extractApiMessage(body, fallback)`**: Reads NestJS error responses whether `body.message` is a string or an array of validation strings, returning a clean user-facing message.

### `apps/web/lib/display-helpers.ts`
Centralizes small pure formatting functions so no component hardcodes URLs or repeats string logic:
- **`getAvatarUrl(imageUrl)`**: Converts a stored filename into `${API_URL}/avatar/<encoded>`, or keeps absolute/root URLs as-is.
- **`getCountryFlagUrl(code)`**: Builds the `flagcdn.com` URL from a 2-letter ISO code.
- **`getFullName(first, last, fallback)`**: Trims and joins first + last names with a fallback.
- **`getInitials(first, last, fallback)`** & **`getShortInitials(label, fallback)`**: Builds avatar fallback letters.
- **`getSafeHttpUrl(value)`**: Uses the browser's `URL` parser to allow only `http://` and `https://` links.
- **`formatShortDate(iso)`**: Extracts `YYYY-MM-DD` from ISO timestamps.
- **`formatLocalTime(timezone)`**: Formats the current local time for an IANA timezone using `Intl.DateTimeFormat`.
- **`safeDecodeParam(value)`**: Safely decodes Next.js route parameters.

### `apps/web/hooks/use-api-resource.ts`
- **`useApiResource<T>(path)`**: A ready-made GET hook that handles loading state, error state, `AbortController` cleanup, stale-response protection, and a `reload()` function. Pass `null` as `path` to pause fetching until ready.

### `apps/web/hooks/use-current-user.ts`
- **`useCurrentUser()`**: Reads the currently logged-in user (`{ id, username, role, profile }`) directly from `RealtimeProvider` (which was hydrated on the server by `app/(community)/layout.tsx`), avoiding extra `/auth/me` requests on every page.

---

## 4. `/profile` Components Explained

### `profile/_lib/profile-config.ts`
The single source of truth for everything related to profiles:
- **`PROFILE_ENDPOINTS`**: All profile & avatar API paths.
- **`LEVELS` / `LEVEL_LABELS`**: Hacker experience levels (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`).
- **`PROFILE_LINKS`**: Metadata for the 9 social/CTF links (GitHub, X/Twitter, LinkedIn, Website, Blog, Discord, Hack The Box, TryHackMe, CTFtime).
- **`TAG_FIELDS`**: Metadata for `skills`, `interests`, and `tools`.
- **`PROFILE_LIMITS` & `PROFILE_IMAGE_RULES`**: Field max lengths and avatar upload rules (2 MB, JPG/PNG/WebP), matching the backend `UpdateProfileDto`.
- **`normalizeProfile(data)`**: Cleans raw JSON from the backend into a safe `Profile` object.
- **`profileToForm(data)` / `formToProfilePayload(form)`**: Converts between API data (`null` for empty fields) and controlled form inputs (`""` for empty fields).
- **`validateProfileForm(form)`**: Runs the Zod `profileFormSchema` and returns `{ [field]: errorMessage }`.

### `profile/_components/ProfileView.tsx`
Shared display components used by both `/profile` and `/profile/[username]`:
- **`ProfileView`**: Renders the 4 profile sections (Identity card with avatar/name/level/location/time/optional email & username, About card, Expertise tag badges, and safe clickable Links) plus an optional `actionSlot` (used for the friend button on public profiles) and `children` (used for `<ProfilePosts>`).
- **`ProfileSkeleton`**: Skeleton placeholders shown during loading.
- **`ProfileStatusCard`**: Displays "Profile unavailable" or "Member not found" with an optional back link.

### `profile/page.tsx` (`/profile`)
Displays the logged-in user's own profile:
- Calls `useApiResource(PROFILE_ENDPOINTS.me)`.
- Normalizes the data and passes `showEmail` to `<ProfileView>` and `canManage` to `<ProfilePosts>`.

### `profile/[username]/page.tsx` (`/profile/[username]`)
Displays another member's public profile:
- Reads `username` from the URL via `useParams()` + `safeDecodeParam()`.
- Calls `apiFetch(PROFILE_ENDPOINTS.byUsername(username))` with `AbortController` so it can distinguish `404` ("Member not found") from general network errors.
- Renders `<ProfileView showUsername actionSlot={<InviteFeat targetUserId={profile.id_user} />} />` and `<ProfilePosts authorId={profile.id_user} />`.

### `profile/[username]/inviteFeat.tsx`
Manages the friend action button on public profiles:
- Compares `useCurrentUser()` with `targetUserId`; renders nothing on your own profile or if the user is blocked.
- Fetches friends, blocked users, outgoing requests, and pending incoming requests in parallel with `Promise.allSettled`.
- Displays the right button state: **"Invite friend"** (`sendFriendRequest`), **"Request sent"** (disabled), **"Accept request"** (`acceptFriendRequest`), or **"Friends"** (disabled).

### `profile/settings/use-profile-form.ts`
Custom hook holding all logic for `/profile/settings`:
- Loads `/profile/me` once with `apiFetch` + `AbortController`.
- Tracks `form` (current edits) vs. `initial` (last saved state) to compute `dirty` (unsaved changes) and support `discard()`.
- Re-validates live via `useMemo(() => validateProfileForm(form), [form])`.
- Exposes `save()` (`PATCH /profile/me`), `uploadPhoto(file)` (`POST /avatar` with `FormData`), and `deletePhoto()` (`DELETE /avatar/me`)—all wrapped with `withMutationToast`.

### `profile/settings/page.tsx` (`/profile/settings`)
The profile settings screen:
- Consumes `useProfileForm()` so the component focuses purely on layout and inputs.
- Uses `Intl.supportedValuesOf("timeZone")` for the timezone dropdown and `Intl.DateTimeFormat().resolvedOptions().timeZone` for the "Detect" button.
- Maps over `TAG_FIELDS` and `PROFILE_LINKS` to avoid repeating JSX.
- Renders a sticky bottom save bar showing live error count / unsaved status, plus `<TwoFactorSettings />` and `<DangerZone profileName={savedName} />`.

### `profile/settings/form-parts.tsx`
Three small reusable form helpers:
- **`Field`**: Label + optional right-side hint (e.g., character counter) + children + accessible error message (`role="alert"`).
- **`TextField`**: Shorthand combining `Field` and `<Input>`.
- **`TagInput`**: Controlled tag editor—press `Enter` or `,` (or blur) to add a tag badge, press `Backspace` on an empty input or click `×` to remove one.

### `profile/settings/DangerZone.tsx`
Account deletion card on `/profile/settings`:
- Opens an `AlertDialog` requiring the user to type their exact saved profile name before enabling the "Delete" button.
- Calls `DELETE /profile/me` via `apiFetch` + `withMutationToast`, then redirects to `/login`.

### `components/profile-posts.tsx` (Related Shared Component)
Displays all posts written by a user on `/profile` and `/profile/[username]`:
- Loads posts via `getPostsByAuthor(authorId, signal)`.
- Supports optimistic liking/unliking (`likePost` / `unlikePost`), sharing (copies post link to clipboard), and—when `canManage` is true or the viewer is a moderator—editing (`<CreatePost>`) and deleting (`deletePost`).

---

## 5. `/team` Components Explained

### `team/_lib/types.ts`
Defines all TypeScript types for the team feature: `TeamRole`, `ViewerRole`, `TeamSummary`, `Team`, `TeamMember`, `SearchUser`, `TeamRequest`, `MyJoinRequest`, `UserInvitation`, `TeamPost`, and `TeamPostsPage`.

### `team/_lib/team-api.ts`
The single API client for the entire `/team` section:
- **`TEAM_ENDPOINTS`**: Every backend path for teams, members, avatars, invitations, join requests, and team posts.
- **`teamApi`**: Clean typed methods (`listAll`, `listByStatus`, `search`, `getTeam`, `create`, `update`, `remove`, `leave`, `uploadImage`, `deleteAvatar`, `getMembers`, `removeMember`, `changeStatus`, `searchUsers`, `invite`, `getTeamInvitations`, `cancelInvitation`, `acceptInvitation`, `rejectInvitation`, `getJoinRequests`, `getMyJoinRequest`, `sendJoinRequest`, `answerJoinRequest`, `getTeamPosts`).
- Every write action is wrapped in `withMutationToast`, and every error uses `extractApiMessage`.

### `team/_lib/team-form.ts`
Shared configuration and logic for both creating and editing a team:
- **`TEAM_FORM_LIMITS` & `TEAM_IMAGE_RULES`**: Validation boundaries matching backend `CreateTeamDto` (name/slug length, bio max 2000, 1–10 specializations, 5 MB max photo).
- **`EMPTY_TEAM_FORM` & `TEAM_LINK_FIELDS`**: Default state and external link metadata (Website, GitHub, Discord, CTFtime).
- **`slugify(value)`**: Auto-generates a URL slug from the team name.
- **`teamToFormValues(team)` / `buildTeamPayload(values)`**: Maps between API team objects and form state.
- **`validateTeamForm(values)`**: Validates form fields using Zod (`teamFormSchema`).

### `team/_lib/get-role.ts`
- **`getTeamRole(user, team, members)`**: Pure function returning `"admin"` (owner or team admin), `"member"`, or `"visitor"`.

### `team/_components/TeamForm.tsx`
Single reusable form component powering **both** `/team/create` and `/team/[teamId]/settings`:
- Strongly typed `setField<K extends keyof TeamFormValues>(field, value)` updates a field and clears its error.
- Automatically generates `slug` from `name` until the user manually edits the slug (or when editing an existing team).
- Integrates `SpecializationMultiSelect`, `CountrySelect`, `SelectOption`, and avatar upload/delete controls.
- Validates on submit with `validateTeamForm`, then passes the cleaned payload to `props.onSubmit`.

### `team/components/` (Form Pickers & Cards)
- **`TeamCard.tsx`**: Clickable card shown in the `/team` directory grid displaying the team avatar, country flag (or globe icon), name, specialization badges, and Open/Closed status badge.
- **`checkboxChoices.tsx` (`SpecializationMultiSelect`)**: Popover + searchable `Command` list grouped by cybersecurity domain (Offensive, Defensive, AppSec, Infrastructure, GRC, Niche). Displays selected items as removable short-label badges.
- **`countrySelection.tsx` (`CountrySelect`)**: Popover + searchable country dropdown powered by `i18n-iso-countries` with Unicode flag emojis.
- **`selectOptions.tsx` (`SelectOption`)**: Controlled Open/Closed dropdown converting `"opened"`/`"closed"` strings to a boolean `status`.

### `team/page.tsx` (`/team`)
Team discovery directory:
- Lets users search by name (debounced 300ms) or filter by tab (`All teams`, `Open teams`, `Closed teams`).
- Cancels stale searches using `AbortController` and renders loading skeletons, an empty state, error retry alert, or a responsive 2-column grid of `<TeamCard>` items.

### `team/create/page.tsx` (`/team/create`)
Thin ~25-line page that renders `<TeamForm>` with `EMPTY_TEAM_FORM`, submits via `teamApi.create(payload)`, and navigates to `/team` on success.

### `team/invitations/page.tsx` & `components/invite_lists.tsx` (`/team/invitations`)
Shows all pending team invitations received by the logged-in user:
- Fetches `/team-invite/userRequests` via `useApiResource` once the Socket.IO connection is ready.
- Listens to `"notifications.changed"` WebSocket events so new invitations appear automatically without refreshing.
- Each `InviteCard` lets the user Accept (`teamApi.acceptInvitation`) or Reject (`teamApi.rejectInvitation`).

### `team/[teamId]/page.tsx` & `TeamProfile.tsx` (`/team/[teamId]`)
- **`page.tsx`**: Decodes `teamId` (which can be a slug or ID), loads the team and its members, handles `401` (redirect to `/login`), `404` ("Team not found"), and error states, then renders `<TeamProfile>`.
- **`TeamProfile.tsx`**: Reads the current user from `useCurrentUser()`, computes `role` with `getTeamRole()`, and conditionally renders:
  - `<TeamHeader>` (everyone)
  - `<TeamActions>` (Settings for managers, Leave for members, Join Request for visitors)
  - `<Tabs>`: `Posts` form (members/admins), `Members` (everyone), `Requests` & `Invitations` (admins when the team is open)
  - `<TeamInfo>` (everyone)
  - `<TeamPosts>` (members, admins, and moderators)

### `team/[teamId]/_components/`
- **`team-header.tsx`**: Displays team avatar, name, tagline, country flag, and specialization badges.
- **`team-actions.tsx`**: Shows Settings link (`canManage`), Leave team confirmation modal (`role === "member"`), or Request to join button (`role === "visitor"` + open team). Checks `teamApi.getMyJoinRequest` on mount so users cannot duplicate an already-pending request.
- **`team-info.tsx`**: Renders the "About" card (bio, ranking, member count, status badge, creation date, requirements, and safe external links from `TEAM_LINK_FIELDS`).
- **`member-list.tsx`**: Lists every team member with avatar, full name, role badge, and a link to their `/profile/[id]`.
- **`post-form.tsx`**: Loads categories to locate the `"team"` category ID, then lets members/admins publish posts to the team via `createPost` from `@/lib/posts-api`.
- **`join-requests.tsx`**: Admin tab listing pending join requests with Accept/Reject buttons (`teamApi.answerJoinRequest`).
- **`invite-request.tsx`**: Admin tab listing pending outgoing invitations with a Cancel button (`teamApi.cancelInvitation`).
- **`TeamPosts.tsx`**: Paginated list of team posts (`teamApi.getTeamPosts`) rendered with `components/ui/teamPostCard.tsx`, supporting edit (`<CreatePost>`) and delete confirmation (`AlertDialog`) for team admins and global moderators.

### `team/[teamId]/settings/` (`/team/[teamId]/settings`)
- **`_lib/useTeamSettings.ts`**: Loads the team and member list in parallel (`Promise.all`) and combines them with `useCurrentUser()` to determine `myRole`.
- **`page.tsx`**: Redirects non-managers back to `/team/[teamId]`. Renders:
  - `<TeamForm>` (edit team details + upload/delete team photo)
  - `<InviteUsers>` & `<MembersList>` (team owners & admins)
  - `<MemberStatus>` (team owner only)
  - `<DangerZone>` (team owner or global admin)
  - `<LeaveTeam>` (team admin who is not the owner)
- **`_components/InviteUsers.tsx`**: Debounced user search (`teamApi.searchUsers`), filtering out current members and tracking who was already invited.
- **`_components/MembersList.tsx`**: Lists members with a role-gated Remove button (owners can remove anyone except themselves; admins can remove plain `USER` members).
- **`_components/MemberStatus.tsx`**: Owner-only role selector (`USER`, `ADMIN`, `OWNER`) with per-member Save buttons (`teamApi.changeStatus`).
- **`_components/DangerZone.tsx`**: Type-to-confirm team deletion dialog (`teamApi.remove`).
- **`_components/LeaveTeam.tsx`**: Confirmation dialog for non-owner admins to leave the team (`teamApi.leave`).
- **`_components/UserAvatar.tsx`**: Small reusable avatar wrapper used in `InviteUsers` and `MembersList`.

---

## 6. Key Simplifications Made (Learning Summary)

1. **Removed Hardcoded Values & Duplicate Config**:
   - Replaced repeated `${API_URL}/avatar/...` and `https://flagcdn.com/w40/...` strings across 10+ files with `getAvatarUrl()` and `getCountryFlagUrl()` in `lib/display-helpers.ts`.
   - Centralized profile constants, endpoints, limits, and links into one file (`profile/_lib/profile-config.ts`) instead of repeating them across `/profile`, `/profile/[username]`, and `/profile/settings`.
   - Merged the two duplicate specialization structures (`GROUPS` + `ABBREVIATIONS`) in `checkboxChoices.tsx` into one list.
2. **Replaced Manual Code with Ready-Made Project & Library Functions**:
   - Replaced raw `fetch()` calls with `apiFetch()` (which handles cookies and automatic 401 token refresh) and fixed the double-`API_URL` path bug on `/profile`.
   - Replaced manual JSON error parsing and toast calls with `extractApiMessage()` and `withMutationToast()`.
   - Replaced manual `useEffect` fetching on `/profile` with the existing `useApiResource()` hook.
   - Replaced redundant `/auth/me` fetches in `TeamProfile` and `useTeamSettings` with the existing `useCurrentUser()` hook.
   - Replaced hand-written validation loops and custom regexes with declarative **Zod** schemas (`validateProfileForm`, `validateTeamForm`).
   - Replaced manual request-counter refs with standard browser `AbortController` cancellation.
3. **Eliminated Massive Code Duplication**:
   - Unified `/profile` and `/profile/[username]` presentation into one `<ProfileView>` component (~500 duplicated lines removed).
   - Unified `/team/create` (previously 467 lines) and `/team/[teamId]/settings` onto the shared `<TeamForm>` component—cutting `/team/create/page.tsx` down to ~25 lines and fixing `TeamForm` so edit mode passes existing `category` and `status` values properly.
   - Merged two overlapping team API files (`team/[teamId]/_lib/team-api.ts` and `team/[teamId]/settings/_lib/teamApi.ts`) into one `team/_lib/team-api.ts`.
   - Removed unused dead/empty files (`profile/type.ts`, `profile/global.css`, `profile/ProfileSkeleton.tsx`, `profile/components/imageInput.tsx`, `team/components/searchInput.tsx`, `team/[teamId]/settings/_components/MyInvitations.tsx`, `team/[teamId]/settings/create/page.tsx`, `components/inputImage.tsx`, `lib/users.ts`) and fixed typos (`DrangerZone.tsx` → `DangerZone.tsx`, double `<AppShell>` in team settings, `"Saved changes"` → `"Save changes"`).
