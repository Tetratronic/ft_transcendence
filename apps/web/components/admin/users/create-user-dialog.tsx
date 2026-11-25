"use client";

import { toast } from "sonner";
import { useState, type FormEvent } from "react";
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
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { createAdminUser } from "@/lib/admin-api";
import {
  roleLabels,
  type GlobalRole,
} from "@/lib/admin-permissions";
import { MemberSelect } from "./member-select";

export function CreateUserDialog({
  open,
  onOpenChange,
  assignable,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignable: GlobalRole[];
  onCreated: (message: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<GlobalRole>(() =>
    assignable.includes("USER") ? "USER" : (assignable[0] ?? "USER"),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roleOptions = Object.fromEntries(
    assignable.map((item) => [item, roleLabels[item]]),
  ) as Record<GlobalRole, string>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const user = await createAdminUser({
        email: email.trim(),
        username: username.trim(),
        password,
        role,
        emailVerified: true,
      });
      onCreated(
        `Created @${user.username}. Share the temporary password securely.`,
      );
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create this account.";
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
            <DialogTitle>Create user</DialogTitle>
            <DialogDescription>
              Create an account with a temporary password. The account is marked
              email-verified so it can sign in immediately.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Account</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="create-email">Email</FieldLabel>
                <Input
                  id="create-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={320}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={pending}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="create-username">Username</FieldLabel>
                <Input
                  id="create-username"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9_-]+"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  disabled={pending}
                />
              </Field>
            </FieldGroup>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Credentials</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="create-password">Temporary password</FieldLabel>
                <Input
                  id="create-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={pending}
                />
              </Field>
            </FieldGroup>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Access</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="create-role">Role</FieldLabel>
                <MemberSelect
                  id="create-role"
                  label="Role"
                  value={role}
                  options={roleOptions}
                  onChange={setRole}
                  disabled={pending}
                />
              </Field>
            </FieldGroup>
          </div>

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
            <Button type="submit" disabled={pending || !assignable.length}>
              {pending && <Spinner data-icon="inline-start" />}
              {pending ? "Creating…" : "Create user"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
