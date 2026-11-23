import type { ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
      )}
    </header>
  );
}

export function AdminSectionHeader({
  id,
  title,
  count,
  description,
}: {
  id?: string;
  title: string;
  count?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-4">
      <div className="flex min-w-0 items-baseline gap-3">
        <h2 id={id} className="text-base font-medium text-foreground">
          {title}
        </h2>
        {count !== undefined && (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {count}
          </span>
        )}
      </div>
      {description && (
        <p className="max-w-2xl text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
