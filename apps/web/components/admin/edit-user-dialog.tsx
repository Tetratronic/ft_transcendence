"use client";

import { toast } from "sonner";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { updateAdminUser, type AdminUser } from "@/lib/admin-api";

export function EditUserDialog({
  open,
  onOpenChange,
  user,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser;
  onSaved: (message: string) => void;
}) {
  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email ?? "");
  const [emailVerified, setEmailVerified] = useState(user.emailVerified ?? true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setUsername(user.username);
    setEmail(user.email ?? "");
    setEmailVerified(user.emailVerified ?? true);
    setPending(false);
    setError(null);
  }, [open, user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const updated = await updateAdminUser(user.id, {
        username: username.trim(),
        ...(user.email !== undefined && { email: email.trim() }),
        emailVerified,
      });
      onSaved(`Updated @${updated.username}.`);
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update this account.";
      toast.error(message);
      setError(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="dark app-theme sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Edit @{user.username}</DialogTitle>
            <DialogDescription>
              Update account identity and email verification state.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-username">Username</FieldLabel>
              <Input
                id="edit-username"
                required
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9_-]+"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={pending}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-email">Email</FieldLabel>
              <Input
                id="edit-email"
                type="email"
                required={user.email !== undefined}
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={pending || user.email === undefined}
              />
              {user.email === undefined && (
                <p className="text-xs text-muted-foreground">
                  Email is hidden for your role.
                </p>
              )}
            </Field>
            <Field orientation="horizontal">
              <input
                id="edit-verified"
                type="checkbox"
                className="size-4 accent-primary"
                checked={emailVerified}
                onChange={(event) => setEmailVerified(event.target.checked)}
                disabled={pending}
              />
              <FieldLabel htmlFor="edit-verified">Email verified</FieldLabel>
            </Field>
          </FieldGroup>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
