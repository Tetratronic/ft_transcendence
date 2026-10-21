// app/search/page.tsx
// Search users by name. URL example: /search?q=zel
// This is a Server Component: the search runs on the server, no useState needed.
import Image from "next/image";
import {AppShell} from "@/components/app-shell"; // adjust to your real path
import { findAll, searchUsers } from "@/lib/users";
import { API_URL } from "@/lib/api";

// In Next.js 15, "searchParams" is a Promise, so we await it.
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();

  // Only search when the user typed something
  let results = query ? await searchUsers(query) : [];
  if (!query){
    results = await findAll();
  }
  console.log("result", results);
  return (
    <AppShell action={<a href="/dashboard" className="button-quiet">Return to feed</a>}>
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,820px)] py-7 sm:py-10">

          {/* ===== HEADER ===== */}
          <header className="mb-8 border-b border-border pb-7">
            <h1 className="display-title text-5xl sm:text-6xl">Find members</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">
              Search by display name or handle.
            </p>
          </header>

          {/* ===== SEARCH FORM =====
              method="GET" puts the text in the URL (?q=...), so results can be bookmarked and shared.
              No JavaScript needed. */}
          <form action="/search" method="GET" role="search" className="mb-8 flex flex-col gap-3 sm:flex-row">
            <div className="field flex-1">
              <label htmlFor="q" className="sr-only">Member name</label>
              <input
                type="search"
                name="q"            // becomes ?q=
                id="q"
                defaultValue={query} // keep the text after searching
                placeholder="Search for a name or handle"
                autoComplete="off"
                autoFocus
              />
            </div>
            <button type="submit" className="button-primary">Search</button>
          </form>

          {/* ===== RESULTS ===== */}
          {/* Case 1: nothing typed yet */}
          {!query && (
            <p className="surface p-6 text-sm text-fg-secondary">
              Type a name above to find a member.
            </p>
          )}

          {/* Case 2: searched but nothing found */}
          {query && results.length === 0 && (
            <div className="surface p-6">
              <h2 className="text-base font-medium">No members found for “{query}”</h2>
              <p className="mt-2 text-sm text-fg-secondary">
                Check the spelling, or try a shorter part of the name.
              </p>
            </div>
          )}

          {/* Case 3: results found */}
          {results.length > 0 && (
            <section aria-label="Search results">
              {/* aria-live announces the count to screen readers */}
              <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
                {results.length} {results.length === 1 ? "member" : "members"} found
              </p>

              <ul className="surface divide-y divide-border">
                {results.map((user) => (
                  <li key={user.email}>
                    {/* The whole row is a link to the user's profile */}
                    <a
                      href={`/profile/${user.name}`}
                      className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover"
                    >
                      <Image
                        key={user.imageUrl}
                        src={`${API_URL}/avatar/${user.imageUrl}`}
                        alt=""   // empty alt: the name next to it already describes the row
                        width={48}
                        height={48}
                        className="size-12 shrink-0 border border-border-strong object-cover grayscale"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{user.displayName}</p>
                        <p className="truncate text-sm text-fg-muted">
                          @{user.name}
                          {user.team ? ` · ${user.team}` : ""}
                        </p>
                      </div>
                      <div className="hidden text-right sm:block">
                        <p className="text-sm">{user.country}</p>
                        <p className="text-xs text-fg-muted">Rank #{user.rank}</p>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}