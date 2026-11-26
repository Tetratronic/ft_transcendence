# What's New: Profile & Team Frontend Refactor

This document summarizes all **new modules, components, helpers, patterns, and fixes** introduced in the `/profile` and `/team` frontend refactor inside `apps/web`.

For a full beginner-friendly walkthrough of every page and technology, see [`FRONTEND_PROFILE_TEAM_GUIDE.md`](./FRONTEND_PROFILE_TEAM_GUIDE.md).

---

## 1. New Shared Display Helpers (`apps/web/lib/display-helpers.ts`)

A new pure utility module eliminates hardcoded avatar URLs, flag URLs, unsafe link handling, and repeated string formatting across profile, team, and post components.

| Helper | Signature | Purpose |
| --- | --- | --- |
| `getAvatarUrl` | `(imageUrl?: string \| null) => string \| undefined` | Converts stored avatar filenames into `${API_URL}/avatar/<encoded>` while keeping absolute or root-relative URLs untouched. |
| `getCountryFlagUrl` | `(countryCode: string) => string` | Builds a `https://flagcdn.com/w40/<code>.png` URL from a 2-letter ISO code. |
| `getFullName` | `(first?, last?, fallback?) => string` | Joins trimmed first and last names cleanly with a configurable fallback. |
| `getInitials` | `(first?, last?, fallback?) => string` | Generates 1–2 uppercase initials from a user's first and last name. |
| `getShortInitials` | `(label?, fallback?) => string` | Generates a 2-letter uppercase fallback from a single label (e.g., team name). |
| `getSafeHttpUrl` | `(value?: string \| null) => string \| null` | Parses URLs with the browser `URL` API and allows only `http://` and `https://` schemes (prevents `javascript:` links). |
| `formatShortDate` | `(isoDate?: string \| null) => string` | Extracts `YYYY-MM-DD` from ISO timestamps. |
| `formatLocalTime` | `(timezone?: string \| null) => string \| null` | Formats the live local time for an IANA timezone using `Intl.DateTimeFormat`. |
| `safeDecodeParam` | `(value: string \| string[] \| undefined) => string` | Safely decodes Next.js dynamic route parameters without throwing on malformed input. |

---

## 2. New Profile Modules

### `apps/web/app/(community)/profile/_lib/profile-config.ts`
Replaces the scattered `settings/config.ts`, `settings/mappers.ts`, `settings/validate.ts`, and `lib/users.ts` files with a single source of truth:
- **`PROFILE_ENDPOINTS`**: Relative paths (`me`, `byUsername`, `uploadAvatar`, `deleteAvatar`) designed for `apiFetch()`.
- **Types**: `Level`, `LinkKey`, `TagKey`, `Profile`, `ProfileForm`, `ProfileFormErrors`.
- **Shared metadata & limits**: `LEVELS`, `LEVEL_LABELS`, `PROFILE_LINKS`, `TAG_FIELDS`, `PROFILE_LIMITS`, `PROFILE_IMAGE_RULES` (aligned with backend `UpdateProfileDto`).
- **Normalizers & mappers**: `normalizeProfile()`, `profileToForm()`, `formToProfilePayload()`.
- **Zod validation**: Declarative `profileFormSchema` + `validateProfileForm()` replacing manual validation loops and custom regexes.

### `apps/web/app/(community)/profile/_components/ProfileView.tsx`
Unifies the presentation of `/profile` (own profile) and `/profile/[username]` (public profile), removing ~500 lines of duplicated JSX:
- **`ProfileView`**: Renders Identity, About, Expertise badges, and safe clickable Links, with props for `showEmail`, `showUsername`, `actionSlot` (used for friend actions), and `children` (used for `<ProfilePosts>`).
- **`ProfileSkeleton`**: Shared loading skeleton replacing duplicated skeletons and the unused `ProfileSkeleton.tsx`.
- **`ProfileStatusCard`**: Consistent card for "Profile unavailable" and "Member not found" states.

### `apps/web/app/(community)/profile/settings/DangerZone.tsx`
- Renamed from the typo `DrangerZone.tsx` and updated to use `PROFILE_ENDPOINTS`, `apiFetch()`, and `withMutationToast()`.

---

## 3. New Unified Team Architecture

Previously, team logic was split and duplicated across `team/[teamId]/_lib/`, `team/[teamId]/settings/_lib/`, `team/[teamId]/settings/_components/TeamForm.tsx`, and a 467-line `team/create/page.tsx`. Everything is now consolidated under `apps/web/app/(community)/team/_lib/` and `_components/`:

### `apps/web/app/(community)/team/_lib/types.ts`
Single source of truth for all team domain types:
- `TeamRole`, `TEAM_ROLES`, `ViewerRole`
- `TeamSummary`, `Team`, `TeamMember`, `SearchUser`
- `TeamRequest`, `MyJoinRequest`, `UserInvitation`
- `TeamPost`, `TeamPostsPage`

### `apps/web/app/(community)/team/_lib/team-api.ts`
Merges the two previous API modules into one typed client:
- **`TEAM_ENDPOINTS`**: Centralized relative paths for team listing, CRUD, members, avatars, invitations, join requests, and team posts.
- **`teamApi`**: Typed methods built on `apiFetch()` (cookie auth + automatic 401 token refresh), `extractApiMessage()`, and `withMutationToast()` for consistent toast feedback on all mutations.

### `apps/web/app/(community)/team/_lib/team-form.ts`
Shared form state, mapping, and validation powering both creation and editing:
- **`TEAM_FORM_LIMITS`**, **`TEAM_IMAGE_RULES`**, **`EMPTY_TEAM_FORM`**, **`TEAM_LINK_FIELDS`**
- **`slugify()`**, **`teamToFormValues()`**, **`buildTeamPayload()`**
- **`teamFormSchema`** & **`validateTeamForm()`** built with Zod v4.

### `apps/web/app/(community)/team/_lib/get-role.ts`
- **`getTeamRole(user, team, members)`**: Shared helper resolving `"admin" | "member" | "visitor"`.

### `apps/web/app/(community)/team/_components/TeamForm.tsx`
- Single reusable form component used by both `/team/create` (now ~25 lines) and `/team/[teamId]/settings`.
- Strongly typed `setField<K extends keyof TeamFormValues>()` helper.
- Auto-slug generation in create mode (stops once the user manually edits the slug).
- Properly preserves existing `category` and `status` values in edit mode.

---

## 4. Key Behavioral & Code Quality Improvements

1. **Consistent Auth & Error Handling**:
   - Replaced raw `fetch()` calls with `apiFetch()` across profile and team views (fixing the double-`API_URL` path bug on `/profile`).
   - Replaced manual `/auth/me` fetches in `TeamProfile` and `useTeamSettings` with the existing `useCurrentUser()` hook from `RealtimeProvider`.
   - Replaced manual data-fetching boilerplate on `/profile` with `useApiResource()`.
2. **Race-Condition Safety**:
   - Replaced ad-hoc request-counter refs with standard browser `AbortController` cleanup across profile, team search, and settings hooks.
3. **Cleaner Form Controls**:
   - Merged duplicate specialization lookup structures in `checkboxChoices.tsx` into a single definition.
   - Standardized controlled `onChange` props across `SpecializationMultiSelect`, `CountrySelect`, and `SelectOption`.
   - Fixed UI bugs including double `<AppShell>` rendering in team settings and button label typos (`"Saved changes"` → `"Save changes"`).

---

## 5. Removed Obsolete / Duplicated Files

| Removed File | Replaced By |
| --- | --- |
| `apps/web/lib/users.ts` | `profile/_lib/profile-config.ts` |
| `apps/web/components/inputImage.tsx` | Avatar upload controls inside `team/_components/TeamForm.tsx` |
| `apps/web/app/(community)/profile/ProfileSkeleton.tsx` | `profile/_components/ProfileView.tsx` (`ProfileSkeleton`) |
| `apps/web/app/(community)/profile/components/imageInput.tsx` | Unused (removed) |
| `apps/web/app/(community)/profile/global.css` | Empty unused file (removed) |
| `apps/web/app/(community)/profile/type.ts` | Empty unused file (removed) |
| `apps/web/app/(community)/profile/settings/DrangerZone.tsx` | `profile/settings/DangerZone.tsx` |
| `apps/web/app/(community)/profile/settings/config.ts` | `profile/_lib/profile-config.ts` |
| `apps/web/app/(community)/profile/settings/mappers.ts` | `profile/_lib/profile-config.ts` |
| `apps/web/app/(community)/profile/settings/validate.ts` | `profile/_lib/profile-config.ts` |
| `apps/web/app/(community)/team/components/searchInput.tsx` | Unused (removed) |
| `apps/web/app/(community)/team/[teamId]/_lib/get-role.ts` | `team/_lib/get-role.ts` |
| `apps/web/app/(community)/team/[teamId]/_lib/team-api.ts` | `team/_lib/team-api.ts` |
| `apps/web/app/(community)/team/[teamId]/settings/_lib/teamApi.ts` | `team/_lib/team-api.ts` |
| `apps/web/app/(community)/team/[teamId]/settings/_lib/teamForm.ts` | `team/_lib/team-form.ts` |
| `apps/web/app/(community)/team/[teamId]/settings/_lib/types.ts` | `team/_lib/types.ts` |
| `apps/web/app/(community)/team/[teamId]/settings/_components/TeamForm.tsx` | `team/_components/TeamForm.tsx` |
| `apps/web/app/(community)/team/[teamId]/settings/_components/MyInvitations.tsx` | Unused (removed; `/team/invitations` uses `components/invite_lists.tsx`) |
| `apps/web/app/(community)/team/[teamId]/settings/create/page.tsx` | Unused duplicate route (removed; `/team/create` is canonical) |
