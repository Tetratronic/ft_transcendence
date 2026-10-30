"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const sections = [
  { value: "friends", label: "Friends", description: "Your friends will appear here." },
  { value: "requests", label: "Requests", description: "Incoming and outgoing friend requests will appear here." },
  { value: "find-people", label: "Find people", description: "Search for people to connect with." },
  { value: "blocked", label: "Blocked", description: "People you have blocked will appear here." },
] as const;

export default function FriendsPage() {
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
          <TabsList variant="line" className="h-10 w-full">
            {sections.map((section) => (
              <TabsTrigger key={section.value} value={section.value}>
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {sections.map((section) => (
          <TabsContent key={section.value} value={section.value} className="px-4 py-8 sm:px-6">
            <p className="text-sm text-muted-foreground">{section.description}</p>
          </TabsContent>
        ))}
      </Tabs>
    </main>
  );
}
