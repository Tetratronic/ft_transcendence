export default function ProfileSkeleton() {
  return (
    <div className="mx-auto w-[min(100%-2rem,1080px)] animate-pulse py-8" aria-label="Loading profile settings" role="status">
      <div className="h-8 w-52 rounded bg-surface-raised" />
      <div className="mt-3 h-4 w-full max-w-sm rounded bg-surface-raised" />
      <div className="mt-6 grid gap-5 md:grid-cols-[210px_minmax(0,1fr)]">
        <div className="h-64 rounded-lg border border-border bg-surface" />
        <div className="space-y-4">
          <div className="h-64 rounded-lg border border-border bg-surface" />
          <div className="h-56 rounded-lg border border-border bg-surface" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}



