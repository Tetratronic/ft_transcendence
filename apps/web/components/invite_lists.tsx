"use client";

import { teamApi } from "@/app/(community)/team/[teamId]/settings/_lib/teamApi";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isApiStatus } from "@/lib/api-client";
import { useApiResource } from "@/hooks/use-api-resource";
import { useRealtime } from "@/components/realtime-provider";

type Invitation = {
  id: string;
  expireDate: string;
  team: { name: string };
  inviter: { username: string };
};

// ---------- one card ----------
function InviteCard({ invite, onDone }: { invite: Invitation; onDone: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // action is "accept" or "reject"
  async function handle(action: "accept" | "reject") {
    setLoading(true);
    try {
      if (action === "accept") await teamApi.acceptInvitation(invite.id);
      else await teamApi.rejectInvitation(invite.id);
      onDone();
    } catch (err) {
      if (isApiStatus(err, 401)) {
        router.replace("/login");
        return;
      }
      if (isApiStatus(err, 404, 409)) {
        onDone();
      }
      // The action reports its error through Sonner.
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>@{invite.inviter.username} invited you</CardTitle>
        <CardDescription>
          Join team <b>{invite.team.name}</b> · expires{" "}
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
  const { socket } = useRealtime();
  const { data: invites, error, reload } = useApiResource<Invitation[]>(socket ? "/team-invite/userRequests" : null);

  useEffect(() => {
    const refresh = (href?: string) => { if (href === "/team/invitations") reload(); };
    socket?.on("notifications.changed", refresh);
    return () => { socket?.off("notifications.changed", refresh); };
  }, [socket, reload]);

  if (error) return <Button variant="ghost" onClick={reload}>Retry loading invitations</Button>;
  if (!invites) return null;
  if (invites.length === 0) return <p>No invitations</p>;

  return (
    <div className="flex flex-col gap-4">
      {invites.map((invite) => (
        <InviteCard key={invite.id} invite={invite} onDone={reload} />
      ))}
    </div>
  );
}