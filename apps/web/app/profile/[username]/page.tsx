// app/u/[username]/page.tsx
// Public profile page. URL example: /u/zel-yama
import Image from "next/image";
import { notFound } from "next/navigation";
import {AppShell }from "@/components/app-shell";             // adjust to your real path
import { SectionHeading }from "@/app/profile/settings/page"; // adjust to your real path
import { getUserByUsername } from "@/lib/users";
import { API_URL } from "@/lib/api";

// In Next.js 15, "params" is a Promise, so the component is async and we await it.
export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  console.log("user not found");
  const user = await getUserByUsername(username);
  console.log("error in user getting " ,user, username);
  // No user with this handle -> show the 404 page
  if (!user) notFound();

  // Format the join date, e.g. "March 2025"
  const joined = new Date(user.joinedAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // Small list of stats shown in the stat strip
  user.rank = 3;
  user.points = 4;
  user.showEmail = true;

  const stats = [
    { label: "Rank", value: `#${user.rank}` },
    { label: "Points", value: user.points.toLocaleString("en-US") },
    { label: "Member since", value: joined },
  ];

  return (
    <AppShell action={<a href="/search" className="button-quiet">Find users</a>}>
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,1160px)] py-7 sm:py-10">

          {/* ===== HEADER: avatar, name, handle ===== */}
          <header className="mb-8 flex flex-col gap-6 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="relative">
                <Image
                  src={`${API_URL}/avatar/${user.imageUrl}`}
                  alt={`Profile picture of ${user.name}`}
                  width={96}
                  height={96}
                  className="size-24 border border-border-strong object-cover grayscale"
                />
                <span className="absolute -bottom-1 -right-1 size-3.5 border-2 border-surface bg-signal" aria-label="Online" />
              </div>
              <div className="min-w-0">
                <h1 className="display-title truncate text-5xl sm:text-6xl">{user.displayName}</h1>
                <p className="mt-2 font-mono text-sm text-fg-muted">@{user.name}</p>
              </div>
            </div>

            {/* Link to the settings page. Only show it when this is the logged-in user's own profile. */}
            <a href="/settings" className="button-secondary self-start sm:self-auto">Edit profile</a>
          </header>

          {/* ===== PRIVATE PROFILE: show only a notice ===== */}
          {user.visibility === "friends" ? (
            <section className="surface p-6 sm:p-8">
              <h2 className="text-lg font-medium">This profile is private</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-fg-secondary">
                {user.displayName} only shares their details with connections.
              </p>
            </section>
          ) : (
            <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_320px]">

              {/* ----- LEFT: bio and details ----- */}
              <div className="min-w-0 space-y-4">
                <section className="surface p-5 sm:p-6" aria-labelledby="about-heading">
                  <SectionHeading
                    id="about-heading"
                    index="01"
                    eyebrow="Presence / Public"
                    title="About"
                    description="What this member works on"
                  />
                  <p className="max-w-prose text-sm leading-7 text-fg-secondary">
                    {user.bio || "This member has not written a bio yet."}
                  </p>
                </section>

                <section className="surface p-5 sm:p-6" aria-labelledby="details-heading">
                  <SectionHeading
                    id="details-heading"
                    index="02"
                    eyebrow="Identity / Details"
                    title="Details"
                    description="Region, team and contact"
                  />
                  {/* <dl> = description list: the correct HTML for label/value pairs */}
                  <dl className="grid gap-x-7 divide-y divide-border sm:grid-cols-2 sm:divide-y-0">
                    <Detail label="Operating region" value={user.country} />
                    <Detail label="Team" value={user.team || "No team"} />
                    <Detail label="Handle" value={`@${user.name}`} />
                    {/* Email is shown only if the user turned on "Expose email address" */}
                    <Detail label="Email" value={user.showEmail ? user.email : "Hidden"} />
                  </dl>
                </section>
              </div>

              {/* ----- RIGHT: stats ----- */}
              <aside className="surface divide-y divide-border md:sticky md:top-[84px]" aria-label="Member statistics">
                {stats.map((s) => (
                  <div key={s.label} className="flex items-baseline justify-between gap-4 px-5 py-4">
                    <span className="text-sm text-fg-muted">{s.label}</span>
                    <span className="font-display text-2xl font-semibold">{s.value}</span>
                  </div>
                ))}
              </aside>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}

// Small reusable row: label on top, value below
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}