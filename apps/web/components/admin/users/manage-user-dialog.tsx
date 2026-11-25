"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminUser,
  type AdminUser,
  type RoleMatrix,
} from "@/lib/admin-api";
import type { AdminSession } from "@/lib/admin-session";
import { AdminUserDetail as UserManagement } from "./user-detail";

type LoadError = { userId: string; message: string };

export function ManageUserDialog({
  userId,
  open,
  onOpenChange,
  actor,
  matrix,
  onChanged,
}: {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actor: AdminSession;
  matrix: RoleMatrix | null;
  onChanged: () => void;
}) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [attempt, setAttempt] = useState(0);

  const currentError = error && error.userId === userId ? error.message : null;
  const loading =
    open &&
    !currentError &&
    (!user || user.id !== userId || !matrix);

  useEffect(() => {
    if (!open || !userId) return;
    const controller = new AbortController();

    getAdminUser(userId, controller.signal)
      .then((detail) => {
        if (controller.signal.aborted) return;
        setUser(detail);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError({
          userId,
          message:
            err instanceof Error ? err.message : "Could not load this member.",
        });
      });

    return () => controller.abort();
  }, [open, userId, attempt]);

  async function reloadUser() {
    if (!userId) return;
    try {
      const detail = await getAdminUser(userId);
      setUser(detail);
      setError(null);
      onChanged();
    } catch (err: unknown) {
      setError({
        userId,
        message:
          err instanceof Error ? err.message : "Could not reload this member.",
      });
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setUser(null);
      setError(null);
    }
    onOpenChange(next);
  }

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="dark app-theme sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {user ? `Manage @${user.username}` : "Manage member"}
          </DialogTitle>
          <DialogDescription>
            Choose an action for this account.
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div role="status" aria-label="Loading member" className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        )}

        {!loading && currentError && !user && (
          <div className="flex flex-col items-start gap-3">
            <Alert variant="destructive">
              <AlertDescription>{currentError}</AlertDescription>
            </Alert>
            <Button variant="outline" onClick={retry}>
              Try again
            </Button>
          </div>
        )}

        {!loading && currentError && user && (
          <Alert variant="destructive">
            <AlertDescription>{currentError}</AlertDescription>
          </Alert>
        )}

        {!loading && user && matrix && (
          <UserManagement
            actor={actor}
            user={user}
            matrix={matrix}
            onRefresh={() => void reloadUser()}
            onDeleted={() => {
              onChanged();
              handleOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
