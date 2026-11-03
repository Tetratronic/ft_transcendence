/* the default of component in Next.js is server component
but server components can't use client-side hooks like useState 
that's why we need to use "use client" directive */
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
];

export default function FriendsPage() {
  const [friendsRefreshKey, setFriendsRefreshKey] = useState(0);
  const [requestsRefreshKey, setRequestsRefreshKey] = useState(0);
  const [blockedRefreshKey, setBlockedRefreshKey] = useState(0);

  // Function to refresh all sections after a user is blocked
  const refreshAfterBlock = () => {
    setFriendsRefreshKey((key) => key + 1);
    setRequestsRefreshKey((key) => key + 1);
    setBlockedRefreshKey((key) => key + 1);
  };

  const renderSectionContent = (tabValue: string) => {
    if (tabValue === "friends") {
      return <FriendsList refreshKey={friendsRefreshKey} />;
    } else if (tabValue === "requests") {
      return (
        <FriendRequests
          refreshKey={requestsRefreshKey}
          onFriendAccepted={() => setFriendsRefreshKey((key) => key + 1)}
        />
      );
    } else if (tabValue === "find-people") {
      return (
        <FriendSearch
          onRequestSent={() => setRequestsRefreshKey((key) => key + 1)}
          onUserBlocked={refreshAfterBlock}
        />
      );
    } else if (tabValue === "discover") {
      return (
        <FriendDiscovery
          onRequestSent={() => setRequestsRefreshKey((key) => key + 1)}
          onFriendAccepted={() => setFriendsRefreshKey((key) => key + 1)}
        />
      );
    } else if (tabValue === "blocked") {
      return <BlockedUsers refreshKey={blockedRefreshKey} />;
    } else {
      return null;
    }
  };

  return (
    /* min-w-0: allows the main element to minify
    flex-1: makes the main element fill the available space */
    <main className="min-w-0 flex-1">
      {/* flex: make the parent container a flexbox
      flex-col: stack children vertically
      gap-2: add vertical spacing between children 8 pixels 
      p*: padding */}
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
              /* key is used by React
              value is used to identify the tab */
              <TabsTrigger key={section.value} value={section.value}>
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {sections.map((section) => (
          <TabsContent key={section.value} value={section.value} className="px-4 py-8 sm:px-6">
            {renderSectionContent(section.value)}
          </TabsContent>
        ))}
      </Tabs>
    </main>
  );
}
