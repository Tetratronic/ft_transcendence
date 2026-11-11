"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/api";

// change this to your backend url

// ---------- one card ----------
function InviteCard({ invite, onDone }: { invite: any; onDone: (id: string) => void }) {
  const [loading, setLoading] = useState(false);

  // action is "accept" or "reject"
  async function handle(action: string) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/team-invite/${invite.id}/${action}`, {
        method: "PATCH",
        credentials: "include", // sends your login cookie
        // if you use a token instead, add:
        // headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) onDone(invite.id); // remove card from the list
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
  const [invites, setInvites] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/team-invite/userRequests`, { credentials: "include" })
      .then((res) =>  res.json())
      .then((data) => setInvites(Array.isArray(data) ? data : data.invites ?? []));
    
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