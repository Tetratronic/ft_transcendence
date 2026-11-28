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
import { Textarea } from "@/components/ui/textarea";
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
  const [name, setName] = useState(user.profile?.name ?? "");
  const [lastName, setLastName] = useState(user.profile?.lastName ?? "");
  const [headline, setHeadline] = useState(user.profile?.headline ?? "");
  const [country, setCountry] = useState(user.profile?.country ?? "");
  const [bio, setBio] = useState(user.profile?.bio ?? "");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        name: name.trim(),
        lastName: lastName.trim(),
        headline: headline.trim(),
        country: country.trim(),
        bio: bio.trim(),
        ...(password.length > 0 && { password }),
      });
      onSaved(
        password.length > 0
          ? `Updated @${updated.username} and reset their password.`
          : `Updated @${updated.username}.`,
      );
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
      <DialogContent className="dark app-theme max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Edit @{user.username}</DialogTitle>
            <DialogDescription>
              Update this account&apos;s identity, profile, and password.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Identity</h3>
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
                  className={[
                    "size-4 rounded-sm accent-primary",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  ].join(" ")}
                  checked={emailVerified}
                  onChange={(event) => setEmailVerified(event.target.checked)}
                  disabled={pending}
                />
                <FieldLabel htmlFor="edit-verified">Email verified</FieldLabel>
              </Field>
            </FieldGroup>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Profile</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="edit-name">First name</FieldLabel>
                <Input
                  id="edit-name"
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={pending}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-last-name">Last name</FieldLabel>
                <Input
                  id="edit-last-name"
                  maxLength={80}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  disabled={pending}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-headline">Headline</FieldLabel>
                <Input
                  id="edit-headline"
                  maxLength={160}
                  placeholder="Web pentester | CTF player"
                  value={headline}
                  onChange={(event) => setHeadline(event.target.value)}
                  disabled={pending}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-country">Country</FieldLabel>
                <Input
                  id="edit-country"
                  maxLength={80}
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  disabled={pending}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-bio">Bio</FieldLabel>
                <Textarea
                  id="edit-bio"
                  maxLength={1000}
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  disabled={pending}
                />
              </Field>
            </FieldGroup>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-medium">Security</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="edit-password">New password</FieldLabel>
                <Input
                  id="edit-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  placeholder="Leave blank to keep the current password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={pending}
                />
                <p className="text-xs text-muted-foreground">
                  Setting a password signs the member out of all sessions.
                </p>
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
