'use client'
import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, Image as ImageIcon, Globe } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { API_URL } from "@/lib/api"
 
type Team = {
    id: string;
    name: string;
    imageUrl?: string;
    country?: string;
    category: string[];
    bio: string;
    ranking?: string;
    requirement?: string;
    status: boolean;
    members?: unknown[];
    Owner_id: string;
}
 
type TeamMember = {
    id: string;
    role: string; // change to your enum if your API returns it as a string
    userId: string;
}
 
type User = {
    userName: string;
    id: string;
    email: string;
}
 
// path where your NestJS serves uploaded images
const IMAGE_BASE = "http://localhost:3001/avatar/"
 
export default function TeamProfile({
    team,
    members,
}: {
    team: Team
    members: TeamMember[]
}) {
    const router = useRouter()
    const [user, setUser] = useState<User | null>(null)
 
    useEffect(() => {
        fetch(`${API_URL}/auth/me`, { credentials: "include" })
            .then((response) => {
                if (!response.ok) throw new Error("Unauthenticated")
                return response.json() as Promise<User>
            })
            .then(setUser)
            .catch(() => router.replace("/login"))
    }, [router])
 
    return (
        <AppShell>
        <div className="mt-10 min-w-55 flex flex-col items-center flex-wrap">
            {/* back link */}
            <div className="w-[80%] flex text-fg-secondary">
                <ChevronLeft className="w-3 h-3 translate-y-1.5 mx-1" />
                <Link className="font-serif underline underline-offset-auto" href="/team">
                    back to team
                </Link>
            </div>
 
            {/* header box */}
            <div className="w-[80%] p-1 m-1 border border-border bg-surface-raised text-fg-secondary">
                <div className="w-full flex items-center m-1 text-fg-secondary">
                    {team.imageUrl ? (
                        <img
                            src={`${IMAGE_BASE}${team.imageUrl}`}
                            alt={team.name}
                            width={55}
                            height={55}
                            className="border border-border rounded-full object-cover"
                        />
                    ) : (
                        <ImageIcon
                            width={55}
                            height={55}
                            className="border border-border rounded-full p-3"
                        />
                    )}
                    <p className="m-1 text-fg font-sans">{team.name}</p>
 
                    {team.country ? (
                        <img
                            src={`https://flagcdn.com/w40/${team.country.toLowerCase()}.png`}
                            width={33}
                            height={20}
                            alt={`${team.country} flag`}
                            className="border border-border flex ml-auto rounded-lg m-2"
                        />
                    ) : (
                        <Globe className="ml-auto m-2 w-6 h-6 text-fg-muted" />
                    )}
                </div>
 
                <div className="flex flex-wrap justify-start">
                    {team.category?.map((item) => (
                        <p
                            key={item}
                            className="m-1 border border-border bg-surface-raised w-fit p-1 h-fit rounded-full font-serif"
                        >
                            {item}
                        </p>
                    ))}
                </div>
            </div>
 
            {/* two columns */}
            <div className="w-[80%] mt-2 gap-2 h-140 flex">
                {/* left panel */}
                <div className="h-full w-1/3 p-2 min-w-33 border border-border bg-surface-raised text-fg-secondary overflow-y-auto">
                    <div className="m-2">
                        <label className="font-serif m-1">About</label>
                        <p className="border border-border rounded-md p-2 font-mono">{team.bio}</p>
                    </div>
                    <div className="m-2 border-b border-border p-1">
                        <label className="font-serif">ranking</label>
                        <span className="ml-auto float-right">#{team.ranking ?? "-"}</span>
                    </div>
                    <div className="m-2 border-b border-border p-1">
                        <label className="font-serif">members</label>
                        <span className="ml-auto float-right">{team.members?.length ?? 1}</span>
                    </div>
                    <div className="m-2 border-b border-border p-1">
                        <label className="font-serif">status</label>
                        <span className="ml-auto float-right">{team.status ? "opened" : "closed"}</span>
                    </div>
                    <div className="m-2 border border-border rounded-md p-1">
                        <label>requirement to join</label>
                        <p>{team.requirement}</p>
                    </div>
                </div>
 
                {/* right panel */}
                <div className="h-full flex-1 border border-border bg-surface-raised text-fg-secondary flex flex-wrap content-start overflow-y-auto">
                    {/* hidden radios = the switch */}
                    <input type="radio" name="team-tab" id="tab-posts" defaultChecked className="peer/posts sr-only" />
                    <input type="radio" name="team-tab" id="tab-members" className="peer/members sr-only" />
                    <input type="radio" name="team-tab" id="tab-events" className="peer/events sr-only" />
 
                    {/* tab buttons */}
                    <label
                        htmlFor="tab-posts"
                        className="w-1/3 text-center cursor-pointer py-2 font-serif border-b-2 border-border text-fg-muted hover:bg-surface-hover peer-checked/posts:border-fg peer-checked/posts:text-fg"
                    >
                        Posts
                    </label>
                    <label
                        htmlFor="tab-members"
                        className="w-1/3 text-center cursor-pointer py-2 font-serif border-b-2 border-border text-fg-muted hover:bg-surface-hover peer-checked/members:border-fg peer-checked/members:text-fg"
                    >
                        Members
                    </label>
                    <label
                        htmlFor="tab-events"
                        className="w-1/3 text-center cursor-pointer py-2 font-serif border-b-2 border-border text-fg-muted hover:bg-surface-hover peer-checked/events:border-fg peer-checked/events:text-fg"
                    >
                        Events
                    </label>
 
                    {/* POSTS panel */}
                    <div className="hidden peer-checked/posts:flex w-full flex-col gap-3 p-3">
                        <textarea
                            placeholder="Post text here..."
                            rows={5}
                            className="border border-border rounded-md p-2 bg-surface-raised w-full"
                        />
                        <button className="self-end border border-border bg-surface-raised hover:bg-surface-hover px-3 py-1 rounded-lg">
                            Post
                        </button>
 
                        <div className="border border-border rounded-md p-2">
                            <div className="flex justify-between text-sm text-fg-muted">
                                <span>Sara</span>
                                <span>Oct 9</span>
                            </div>
                            <p className="mt-1">Practice tonight at 8pm, don&apos;t forget your gear!</p>
                        </div>
                        <div className="border border-border rounded-md p-2">
                            <div className="flex justify-between text-sm text-fg-muted">
                                <span>Youssef</span>
                                <span>Oct 7</span>
                            </div>
                            <p className="mt-1">We are looking for one more player for the next tournament.</p>
                        </div>
                    </div>
 
                    {/* MEMBERS panel (real data) */}
                    <ul className="hidden peer-checked/members:flex w-full flex-col gap-2 p-3">
                        {(!members || members.length === 0) && <li className="text-fg-muted">No members yet.</li>}
                        {members?.map((m) => (
                            <li
                                key={m.userId}
                                className="flex items-center justify-between border border-border rounded-md p-2"
                            >
                                <span className="font-mono">{m.userId}</span>
                                <span className="text-sm border border-border rounded-full px-2">{String(m.role)}</span>
                            </li>
                        ))}
                    </ul>
 
                    {/* EVENTS panel (examples) */}
                    <ul className="hidden peer-checked/events:flex w-full flex-col gap-2 p-3">
                        <li className="border border-border rounded-md p-2">
                            <p className="text-fg">Weekly Practice</p>
                            <p className="text-sm text-fg-muted">Oct 12, 20:00 · Discord</p>
                        </li>
                        <li className="border border-border rounded-md p-2">
                            <p className="text-fg">Regional Tournament</p>
                            <p className="text-sm text-fg-muted">Oct 20, 14:00 · Online</p>
                        </li>
                    </ul>
                </div>
            </div>
 
            {/* actions */}
            <div className="mt-3 flex items-center">
                <Link
                    href={`/team/${team.id}/settings`}
                    className="border border-border bg-surface-raised hover:bg-surface-hover p-2 mx-3 rounded-lg"
                >
                    settings
                </Link>
                <button className="border border-border bg-surface-raised hover:bg-surface-hover p-2 mx-3 rounded-lg">
                    join Team
                </button>
                <button className="border border-border bg-surface-raised hover:bg-surface-hover p-2 mx-3 rounded-lg">
                    leave team
                </button>
            </div>
        </div>
        </AppShell>
    );
}
 