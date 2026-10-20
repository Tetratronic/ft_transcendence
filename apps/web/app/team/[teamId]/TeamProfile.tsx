'use client'
import Link from "next/link"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
    ChevronLeft, Image as ImageIcon, Globe, Mail, Phone, MessageCircle,
    Link2, ExternalLink, Settings, UserPlus, LogOut,
} from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { API_URL } from "@/lib/api"

type Team = {
    id: string
    name: string
    imageUrl?: string
    country?: string
    category: string[]
    bio: string
    ranking?: string
    requirement?: string
    status: boolean
    members?: unknown[]
    Owner_id: string
}

type TeamMember = {
    id: string
    role: string
    userId: string
}

type User = {
    userName: string
    id: string
    email: string
}

const IMAGE_BASE = "http://localhost:3001/avatar/"

const CONTACTS = [
    { icon: Mail, label: "Email", value: "team@example.com", href: "mailto:team@example.com" },
    { icon: Phone, label: "Phone", value: "+212 6 12 34 56 78", href: "tel:+212612345678" },
    { icon: MessageCircle, label: "Discord", value: "discord.gg/exampleteam", href: "https://discord.gg/exampleteam" },
]

const SOCIALS = [
    { label: "Twitter / X", handle: "@exampleteam", href: "https://x.com/exampleteam" },
    { label: "Instagram", handle: "@example.team", href: "https://instagram.com/example.team" },
    { label: "Twitch", handle: "twitch.tv/exampleteam", href: "https://twitch.tv/exampleteam" },
    { label: "Website", handle: "exampleteam.gg", href: "https://exampleteam.gg" },
]

/* ---------- shared styles ---------- */
const btnBase =
    "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border font-sans text-sm font-medium " +
    "transition focus:outline-none focus-visible:ring-2 focus-visible:ring-fg-muted " +
    "disabled:opacity-50 disabled:cursor-not-allowed"
const btnPrimary = `${btnBase} bg-fg text-surface-raised border-fg hover:opacity-90`
const btnSecondary = `${btnBase} bg-surface-raised text-fg border-border hover:bg-surface-hover hover:border-fg-muted`
const btnDanger = `${btnBase} bg-surface-raised text-red-600 border-red-300 hover:bg-red-50 hover:border-red-500`

const card = "border border-border bg-surface-raised text-fg-secondary rounded-lg shadow-sm"
const tabLabel =
    "w-1/3 text-center cursor-pointer py-2 font-serif text-sm border-b-2 border-border text-fg-muted transition hover:bg-surface-hover"

export default function TeamPage() {
    const router = useRouter()
    const { teamId } = useParams<{ teamId: string }>()

    const [user, setUser] = useState<User | null>(null)
    const [team, setTeam] = useState<Team | null>(null)
    const [members, setMembers] = useState<TeamMember[]>([])
    const [error, setError] = useState<string | null>(null)

    // auth check
    useEffect(() => {
        fetch(`${API_URL}/auth/me`, { credentials: "include" })
            .then((response) => {
                if (!response.ok) throw new Error("Unauthenticated")
                return response.json() as Promise<User>
            })
            .then(setUser)
            // .catch(() => router.replace("/login"))
    }, [router])

    // load team + members (ASSUMED endpoints: adjust to your NestJS routes)
    useEffect(() => {
        if (!teamId) return
        fetch(`${API_URL}/team/${teamId}`, { credentials: "include" })
            .then((r) => {
                if (!r.ok) throw new Error("Team not found")
                return r.json() as Promise<Team>
            })
            .then(setTeam)
            .catch((e) => setError(e.message))

        fetch(`${API_URL}/team/${teamId}/members`, { credentials: "include" })
            .then((r) => (r.ok ? (r.json() as Promise<TeamMember[]>) : []))
            .then(setMembers)
            .catch(() => setMembers([]))
    }, [teamId])
    if (!user){
     return ( <AppShell>
                <p className="mt-10 text-center font-sans text-fg-muted">{error}</p>
            </AppShell>);   
    }
    if (error) {
        return (
            <AppShell>
                <p className="mt-10 text-center font-sans text-fg-muted">{error}</p>
            </AppShell>
        )
    }

    if (!team) {
        return (
            <AppShell>
                <p className="mt-10 text-center font-sans text-fg-muted">Loading...</p>
            </AppShell>
        )
    }
    console.log("team", team );
    console.log("members ", members);
    return (
        <AppShell>
            <div className="mt-10 min-w-55 flex flex-col items-center flex-wrap font-sans">
                {/* back link */}
                <div className="w-[80%] flex items-center text-fg-secondary">
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    <Link className="font-serif text-sm underline underline-offset-4 hover:text-fg" href="/team">
                        back to team
                    </Link>
                </div>

                {/* header box */}
                <div className={`w-[80%] p-3 mt-2 ${card}`}>
                    <div className="w-full flex items-center gap-3">
                        {team.imageUrl ? (
                            <img
                                src={`${IMAGE_BASE}${team.imageUrl}`}
                                alt={team.name}
                                width={55}
                                height={55}
                                className="border border-border rounded-full object-cover w-[55px] h-[55px]"
                            />
                        ) : (
                            <ImageIcon
                                width={55}
                                height={55}
                                className="border border-border rounded-full p-3 text-fg-muted"
                            />
                        )}
                        <h1 className="font-sans text-xl font-semibold text-fg">{team.name}</h1>

                        {team.country ? (
                            <img
                                src={`https://flagcdn.com/w40/${team.country.toLowerCase()}.png`}
                                width={33}
                                height={20}
                                alt={`${team.country} flag`}
                                className="border border-border ml-auto rounded-md"
                            />
                        ) : (
                            <Globe className="ml-auto w-6 h-6 text-fg-muted" />
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3">
                        {team.category?.map((item) => (
                            <span
                                key={item}
                                className="border border-border bg-surface-raised px-3 py-0.5 rounded-full font-serif text-sm text-fg-secondary"
                            >
                                {item}
                            </span>
                        ))}
                    </div>
                </div>

                {/* two columns */}
                <div className="w-[80%] mt-2 gap-2 h-140 flex">
                    {/* left panel */}
                    <div className={`h-full w-1/3 p-3 min-w-33 overflow-y-auto ${card}`}>
                        <div className="mb-3">
                            <label className="font-serif text-sm text-fg">About</label>
                            <p className="mt-1 border border-border rounded-md p-2 font-mono text-sm">{team.bio}</p>
                        </div>
                        <div className="mb-3 border-b border-border pb-1 flex justify-between text-sm">
                            <label className="font-serif text-fg">Ranking</label>
                            <span className="font-mono">#{team.ranking ?? "-"}</span>
                        </div>
                        <div className="mb-3 border-b border-border pb-1 flex justify-between text-sm">
                            <label className="font-serif text-fg">Members</label>
                            <span className="font-mono">{team.members?.length ?? 1}</span>
                        </div>
                        <div className="mb-3 border-b border-border pb-1 flex justify-between text-sm">
                            <label className="font-serif text-fg">Status</label>
                            <span className="font-mono">{team.status ? "opened" : "closed"}</span>
                        </div>
                        <div className="border border-border rounded-md p-2 text-sm">
                            <label className="font-serif text-fg">Requirement to join</label>
                            <p className="mt-1 font-sans">{team.requirement}</p>
                        </div>
                    </div>

                    {/* right panel */}
                    <div className={`h-full flex-1 flex flex-wrap content-start overflow-y-auto ${card}`}>
                        {/* hidden radios = the switch */}
                        <input type="radio" name="team-tab" id="tab-posts" defaultChecked className="peer/posts sr-only" />
                        <input type="radio" name="team-tab" id="tab-members" className="peer/members sr-only" />
                        <input type="radio" name="team-tab" id="tab-events" className="peer/events sr-only" />

                        {/* tab buttons */}
                        <label htmlFor="tab-posts" className={`${tabLabel} peer-checked/posts:border-fg peer-checked/posts:text-fg`}>
                            Posts
                        </label>
                        <label htmlFor="tab-members" className={`${tabLabel} peer-checked/members:border-fg peer-checked/members:text-fg`}>
                            Members
                        </label>
                        <label htmlFor="tab-events" className={`${tabLabel} peer-checked/events:border-fg peer-checked/events:text-fg`}>
                            Events
                        </label>

                        {/* POSTS panel */}
                        <div className="hidden peer-checked/posts:flex w-full flex-col gap-3 p-3">
                            <textarea
                                placeholder="Post text here..."
                                rows={5}
                                className="border border-border rounded-md p-2 bg-surface-raised w-full font-sans text-sm text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-fg-muted"
                            />
                            <button className={`${btnPrimary} self-end`}>Post</button>

                            <div className="border border-border rounded-md p-2">
                                <div className="flex justify-between text-xs text-fg-muted font-serif">
                                    <span>Sara</span>
                                    <span>Oct 9</span>
                                </div>
                                <p className="mt-1 text-sm font-sans">Practice tonight at 8pm, don&apos;t forget your gear!</p>
                            </div>
                            <div className="border border-border rounded-md p-2">
                                <div className="flex justify-between text-xs text-fg-muted font-serif">
                                    <span>Youssef</span>
                                    <span>Oct 7</span>
                                </div>
                                <p className="mt-1 text-sm font-sans">We are looking for one more player for the next tournament.</p>
                            </div>
                        </div>

                        {/* MEMBERS panel (real data) */}
                        <ul className="hidden peer-checked/members:flex w-full flex-col gap-2 p-3">
                            {members.length === 0 && <li className="text-fg-muted text-sm font-sans">No members yet.</li>}
                            {members.map((m) => (
                                <li
                                    key={m.userId}
                                    className="flex items-center justify-between border border-border rounded-md p-2"
                                >
                                    <span className="font-mono text-sm">{m.userId}</span>
                                    <span className="text-xs font-serif border border-border rounded-full px-2 py-0.5">
                                        {String(m.role)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        {/* EVENTS panel (examples) */}
                        <ul className="hidden peer-checked/events:flex w-full flex-col gap-2 p-3">
                            <li className="border border-border rounded-md p-2">
                                <p className="text-fg font-sans text-sm font-medium">Weekly Practice</p>
                                <p className="text-xs text-fg-muted font-mono">Oct 12, 20:00 · Discord</p>
                            </li>
                            <li className="border border-border rounded-md p-2">
                                <p className="text-fg font-sans text-sm font-medium">Regional Tournament</p>
                                <p className="text-xs text-fg-muted font-mono">Oct 20, 14:00 · Online</p>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* contact + social media */}
                <div className="w-[80%] mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                    {/* team contact */}
                    <div className={`border-t-2 border-t-fg p-3 ${card}`}>
                        <h3 className="flex items-center gap-2 font-serif text-fg mb-3 pb-2 border-b border-border">
                            <Mail className="w-4 h-4 text-fg-muted" />
                            Team contact
                        </h3>
                        <ul className="flex flex-col gap-2">
                            {CONTACTS.map(({ icon: Icon, label, value, href }) => (
                                <li key={label}>
                                    <a
                                        href={href}
                                        className="group flex items-center gap-3 border border-border rounded-lg p-2 transition hover:bg-surface-hover hover:border-fg-muted"
                                    >
                                        <span className="flex items-center justify-center w-8 h-8 rounded-full border border-border bg-surface-raised shrink-0 transition group-hover:border-fg-muted">
                                            <Icon className="w-4 h-4 text-fg-muted group-hover:text-fg" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs text-fg-muted font-serif">{label}</p>
                                            <p className="font-mono text-sm text-fg truncate">{value}</p>
                                        </div>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* social media */}
                    <div className={`border-t-2 border-t-fg p-3 ${card}`}>
                        <h3 className="flex items-center gap-2 font-serif text-fg mb-3 pb-2 border-b border-border">
                            <Link2 className="w-4 h-4 text-fg-muted" />
                            Social media
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {SOCIALS.map(({ label, handle, href }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex items-center gap-2 border border-border rounded-full px-3 py-1 transition hover:bg-surface-hover hover:border-fg-muted"
                                >
                                    <span className="font-serif text-sm text-fg">{label}</span>
                                    <span className="font-mono text-xs text-fg-muted">{handle}</span>
                                    <ExternalLink className="w-3 h-3 text-fg-muted transition group-hover:text-fg group-hover:translate-x-0.5" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>

                {/* actions */}
                <div className="mt-5 mb-10 flex flex-wrap items-center justify-center gap-3">
                    <Link href={`/team/${team.id}/settings`} className={btnSecondary}>
                        <Settings className="w-4 h-4" />
                        Settings
                    </Link>
                    <button className={btnPrimary}>
                        <UserPlus className="w-4 h-4" />
                        Join team
                    </button>
                    <button className={btnDanger}>
                        <LogOut className="w-4 h-4" />
                        Leave team
                    </button>
                </div>
            </div>
        </AppShell>
    )
}