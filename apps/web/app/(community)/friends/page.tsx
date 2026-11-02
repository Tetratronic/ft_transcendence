"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FriendSearch } from "./components/FriendSearch";
import { FriendDiscovery } from "./components/FriendDiscovery";
import { FriendRequests } from "./components/FriendRequests";
import { FriendsList } from "./components/FriendsList";
import { BlockedUsers } from "./components/BlockedUsers";

const sections = [
  { value: "friends", label: "Friends" },
  { value: "requests", label: "Requests" },
  { value: "discover", label: "Discover" },
  { value: "find-people", label: "Find people" },
  { value: "blocked", label: "Blocked" },
] as const;

export default function FriendsPage() {
  const [friendsRefreshKey, setFriendsRefreshKey] = useState(0);
  const [requestsRefreshKey, setRequestsRefreshKey] = useState(0);
  const [blockedRefreshKey, setBlockedRefreshKey] = useState(0);

  const refreshAfterBlock = () => {
    setFriendsRefreshKey((key) => key + 1);
    setRequestsRefreshKey((key) => key + 1);
    setBlockedRefreshKey((key) => key + 1);
  };

  return (
    <main className="min-w-0 flex-1">
      <header className="flex flex-col gap-2 px-4 pt-7 pb-5 sm:px-6">
        <p className="font-mono text-xs text-muted-foreground">YOUR COMMUNITY</p>
        <h1 className="text-2xl font-semibold tracking-tight">Friends</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Find people, manage friend requests, and keep track of your connections.
        </p>
      </header>

      <Tabs defaultValue="friends" className="gap-0">
        <div className="px-4 sm:px-6">
          <TabsList variant="line" className="h-10 min-w-full w-max">
            {sections.map((section) => (
              <TabsTrigger key={section.value} value={section.value}>
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {sections.map((section) => (
          <TabsContent key={section.value} value={section.value} className="px-4 py-8 sm:px-6">
            {section.value === "friends" ? <FriendsList refreshKey={friendsRefreshKey} /> :
              section.value === "requests" ? (
                <FriendRequests
                  refreshKey={requestsRefreshKey}
                  onFriendAccepted={() => setFriendsRefreshKey((key) => key + 1)}
                />
              ) : section.value === "find-people" ? (
                <FriendSearch
                  onRequestSent={() => setRequestsRefreshKey((key) => key + 1)}
                  onUserBlocked={refreshAfterBlock}
                />
              ) : section.value === "discover" ? (
                <FriendDiscovery
                  onRequestSent={() => setRequestsRefreshKey((key) => key + 1)}
                  onFriendAccepted={() => setFriendsRefreshKey((key) => key + 1)}
                />
              ) : section.value === "blocked" ? (
                <BlockedUsers refreshKey={blockedRefreshKey} />
              ) : (
                null
            )}
          </TabsContent>
        ))}
      </Tabs>
    </main>
  );
}
