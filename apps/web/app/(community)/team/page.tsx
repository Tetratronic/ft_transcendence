"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AlertCircle, Plus, Search, X } from "lucide-react"

import { apiFetch } from "@/lib/api-client"
import TeamCard from "./components/TeamCard"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type Team = {
  id: string | number
  name: string
  imageUrl?: string
  category?: string[]
  status: boolean 
  country?: string
  slug: string
}

type Filter = "all" | "open" | "closed"

const FILTER_ENDPOINTS: Record<Filter, string> = {
  all: "/team/all",
  open: "/team/status?status=true",
  closed: "/team/status?status=false",
}

const SEARCH_DEBOUNCE_MS = 300

// 1 card per row on mobile, 2 per row from 640px up.
// minmax(0,1fr) lets columns shrink so cards never overflow the container.
const GRID_CLASSES =
  "grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-[repeat(2,minmax(0,1fr))]"

export default function TeamProfile() {
  const [teams, setTeams] = useState<Team[]>([])
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Used to ignore responses from outdated requests (fast typing / quick filter changes)
  const requestId = useRef(0)

  useEffect(() => {
    const trimmed = query.trim()
    const id = ++requestId.current
    const controller = new AbortController()

    const load = async () => {
      setLoading(true)
      try {
        const url = trimmed
          ? `/team/search?name=${encodeURIComponent(trimmed)}`
          : FILTER_ENDPOINTS[filter]

        const response = await apiFetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error(`Error ${response.status}`)

        const data: unknown = await response.json()
        if (controller.signal.aborted || id !== requestId.current) return // a newer request replaced this one

        setTeams(Array.isArray(data) ? (data as Team[]) : [])
        setError(null)
      } catch {
        if (controller.signal.aborted || id !== requestId.current) return
        setError(
          trimmed
            ? "Unable to search teams."
            : "Unable to load teams. Please try again."
        )
      } finally {
        if (!controller.signal.aborted && id === requestId.current) setLoading(false)
      }
    }

    // Debounce only while searching; filters load immediately
    const timer = setTimeout(load, trimmed ? SEARCH_DEBOUNCE_MS : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, filter, reloadKey])

  const handleFilterChange = useCallback((value: string) => {
    setQuery("") // search and filters are mutually exclusive
    setFilter(value as Filter)
  }, [])

  const retry = () => setReloadKey((k) => k + 1)

  return (
    <main className="min-h-screen overflow-x-hidden bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-8">
        {/* Header */}
        <section className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            COMMUNITY / TEAMS
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Find your team
              </h1>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                Discover cybersecurity teams, find players with similar
                interests, and join a team for your next challenge.
              </p>
            </div>

            <Button
              render={<Link href="/team/create" />}
              nativeButton={false}
              size="lg"
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              Create team
            </Button>
          </div>
        </section>

        {/* Search + filters */}
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search teams"
                placeholder="Search by team name..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 pr-9"
              />
              {query && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>

            <Tabs value={filter} onValueChange={handleFilterChange}>
              <TabsList>
                <TabsTrigger value="all">All teams</TabsTrigger>
                <TabsTrigger value="open">Open teams</TabsTrigger>
                <TabsTrigger value="closed">Closed teams</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardContent>
        </Card>

        {/* Results */}
        <section>
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Something went wrong</AlertTitle>
              <AlertDescription className="flex items-center justify-between gap-4">
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={retry}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : loading && teams.length === 0 ? (
            <div className={GRID_CLASSES}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-xl" />
              ))}
            </div>
          ) : teams.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="mx-auto max-w-md space-y-3 px-6 py-12 text-center">
                <h2 className="text-lg font-semibold">No teams found</h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  Try another search or create a new team and start building
                  your own cybersecurity community.
                </p>
                <Button
                  variant="outline"
                  render={<Link href="/team/create" />}
                  nativeButton={false}
                >
                  Create a team
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Teams</h2>
                <Badge variant="secondary">
                  {teams.length} {teams.length === 1 ? "team" : "teams"}
                </Badge>
              </div>

              <div
                className={`${GRID_CLASSES} transition-opacity ${
                  loading ? "opacity-60" : ""
                }`}
              >
                {teams.map((team) => (
                  
                  <div key={team.id} className="min-w-0 overflow-hidden rounded-xl">
                    <TeamCard
                      teamId={team.id}
                      name={team.name}
                      imageUrl={team.imageUrl}
                      category={team.category}
                      status={team.status}
                      country={team.country}
                      slug={team.slug}
                    />
                    
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}