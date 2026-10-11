
"use client"

import { AppShell } from "@/components/app-shell"
import TeamCard from "./components/TeamCard"
import InputFrom from "@/components/InputForm"
import { useState, useEffect } from "react"

const onClickGetALL = async (
  setTeams: (data: any[]) => void,
  setError: (str: string | null) => void,
  num: number
) => {
  try {
    let response: Response

    if (num === 1) {
      response = await fetch("http://localhost:3001/team/all")
    } else if (num === 2) {
      response = await fetch("http://localhost:3001/team/status?status=true")
    } else {
      response = await fetch("http://localhost:3001/team/status?status=false")
    }

    if (!response.ok) {
      throw new Error(`Error ${response.status}`)
    }

    const json = await response.json()

    setTeams(json)
    setError(null)
  } catch (error) {
    console.error(error)
    setError("Unable to load teams. Please try again.")
  }
}

export default function TeamProfile() {
  const [teams, setTeams] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
 
  useEffect(()=>{
    onClickGetALL(setTeams, setError, 1);
  }, [])
  const searchFetch = async (str: string) => {
    try {
      if (!str.trim()) {
        await onClickGetALL(setTeams, setError, 1)
        return
      }

      const response = await fetch(
        `http://localhost:3001/team/search?search=${encodeURIComponent(str)}`
      )

      if (!response.ok) {
        throw new Error(`Error ${response.status}`)
      }

      const json = await response.json()

      setTeams(json)
      setError(null)
    } catch (error) {
      console.error(error)
      setError("Unable to search teams.")
    }
  }

  const buttonStyle =
    "rounded-lg border border-border bg-surface-raised px-4 py-2 text-sm font-medium text-fg-secondary transition-all hover:border-accent hover:bg-accent hover:text-fg active:scale-95"

  return (
    <AppShell>

    
    <main className="min-h-screen bg-surface px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">

        {/* Header */}
        <section className="mb-8">
          <p className="mb-2 text-sm font-medium text-fg-muted">
            COMMUNITY / TEAMS
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                Find your team
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-fg-muted sm:text-base">
                Discover cybersecurity teams, find players with similar
                interests, and join a team for your next challenge.
              </p>
            </div>

            <a
              href="/team/create"
              className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-fg transition-all hover:opacity-90 active:scale-95 sm:w-auto"
            >
              + Create team
            </a>
          </div>
        </section>

        
        <section className="rounded-xl border border-border bg-surface-raised p-4 shadow-sm sm:p-5">

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-fg">
              Search teams
            </label>

            <InputFrom
              placeHolder="Search by team name..."
              check={false}
              value=""
              onChange={searchFetch}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={buttonStyle}
              onClick={() =>
                onClickGetALL(setTeams, setError, 1)
              }
              onLoad={() =>
                onClickGetALL(setTeams, setError, 1)}
            >
              All teams
            </button>

            <button
              className={buttonStyle}
              onClick={() =>
                onClickGetALL(setTeams, setError, 2)
              }
            >
              Open teams
            </button>

            <button
              className={buttonStyle}
              onClick={() =>
                onClickGetALL(setTeams, setError, 3)
              }
            >
              Closed teams
            </button>
          </div>
        </section>

       
        <section className="mt-8">

          {error && (
            <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-center">
              <p className="font-medium text-danger">
                {error}
              </p>

              <button
                onClick={() =>
                  onClickGetALL(setTeams, setError, 1)
                }
                className="mt-3 text-sm text-fg-secondary underline underline-offset-4 hover:text-fg"
              >
                Try again
              </button>
            </div>
          )}

          {!error && teams.length === 0 && (
            <div className="rounded-xl border border-dashed border-border bg-surface-raised px-6 py-12 text-center">
              <div className="mx-auto max-w-md">
                <h2 className="text-lg font-semibold text-fg">
                  No teams found
                </h2>

                <p className="mt-2 text-sm leading-6 text-fg-muted">
                  Try another search or create a new team and start building
                  your own cybersecurity community.
                </p>

                <a
                  href="/team/create"
                  className="mt-5 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg"
                >
                  Create a team
                </a>
              </div>
            </div>
          )}

          {!error && teams.length > 0 && (
            <>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-fg">
                  Teams
                </h2>

                <span className="text-sm text-fg-muted">
                  {teams.length} {teams.length === 1 ? "team" : "teams"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map((team) => (
                  <TeamCard
                    key={team.id}
                    teamId={team.id}
                    name={team.name}
                    imageUrl={team.imageUrl}
                    category={team.category}
                    status={team.status}
                    country={team.country}
                  />
                ))}
              </div>
            </>
          )}
        </section>

      </div>
    </main>
    </AppShell>
  )
}

