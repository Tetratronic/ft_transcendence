"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

type TeamInviteItem = {
  id: string;
  expireDate: string;
  inviter?: { name?: string | null } | null;
  team?: { name?: string | null } | null;
};

// ---------- one card ----------
function InviteCard({ invite, onDone }: { invite: TeamInviteItem; onDone: (id: string) => void }) {
  const [loading, setLoading] = useState(false);

  // action is "accept" or "reject"
  async function handle(action: string) {
    setLoading(true);
    try {
      const res = await apiFetch(`/team-invite/${invite.id}/${action}`, {
        method: "PATCH",
      });
      if (res.ok) onDone(invite.id); // remove card from the list
    } catch {
      // Keep card visible so the user can retry.
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{invite.inviter?.name} invited you</CardTitle>
        <CardDescription>
          Join team <b>{invite.team?.name}</b> · expires{" "}
          {new Date(invite.expireDate).toLocaleDateString()}
        </CardDescription>
      </CardHeader>

      <CardFooter className="flex gap-2">
        <Button disabled={loading} onClick={() => handle("accept")}>
          Accept
        </Button>
        <Button disabled={loading} variant="outline" onClick={() => handle("reject")}>
          Reject
        </Button>
      </CardFooter>
    </Card>
  );
}

// ---------- the list ----------
export default function InviteList() {
  const [invites, setInvites] = useState<TeamInviteItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/team-invite/userRequests", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : (data?.invites ?? []);
      })
      .then((list) => {
        if (!controller.signal.aborted) {
          setInvites(list);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setInvites([]);
        }
      });

    return () => controller.abort();
  }, []);

  

  function removeInvite(id: string) {
    setInvites(invites.filter((i) => i.id !== id));
  }

  if (invites.length === 0) return <p>No invitations</p>;

  return (
    <div className="flex flex-col gap-4">
      {invites.map((invite) => (
        <InviteCard key={invite.id} invite={invite} onDone={removeInvite} />
      ))}
    </div>
  );
}