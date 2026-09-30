"use client"
import TeamCard from "./components/TeamCard"
import InputFrom from "@/components/InputForm"
import { useState } from "react"

const onClickGetALL = async (
  SetTeams: (data: any[]) => void,
  SetError: (str: string | null) => void,
  num: number
) => {
  try {
    let response!: Response; 

    if (num == 1) {
      response = await fetch("http://localhost:3001/team/all")
    }
    if (num == 2) {
      response = await fetch("http://localhost:3001/team/status?status=true")
    }
    if (num == 3) {
      response = await fetch("http://localhost:3001/team/status?status=false")
    }

    if (!response.ok) {
      throw new Error(`Error ${response.status}`);
    }
    const json = await response.json();

    SetTeams(json);
    SetError(null);

  } catch (error) {
    SetError("Error i can't find teams or inter error server ");
    console.log(error);
  }
}

export default function TeamProfile() {

  const [Teams, setTeams] = useState<any[]>([]);
  const [Error, SetError] = useState<string | null>("");

  const SearchFetch = async (str: string) => {
    try {
      const response = await fetch(`http://localhost:3001/team/search?search=${str}`)
      if (!response.ok) {
        // throw new Error(`Error ${response.status}`);
      }
      SetError(null)

      const json = await response.json();
      setTeams(json);

    } catch (error) {
      alert(error);
    }
  }

  var style = " p-2 border-border border bg-surface-raised hover:bg-accent  rounded-md  "

return (
    <div className="flex justify-center min-h-screen px-4 py-10 sm:py-16 " >
      <div className="w-full max-w-3xl " >
        <h1 className="text-fg-muted font-sans text-xs">teams tap search </h1>
        <h1 className="text-fg text-xl sm:text-2xl font-mono font-semibold mt-1" >palce where you can find team </h1>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-4">
          <div className="flex-1">
            <InputFrom placeHolder="search"
              value=""
              onChange={SearchFetch}
            />
          </div>
          <div className="flex translate-y-5 justify-center sm:justify-end gap-2">
            <button className={style} onClick={() => onClickGetALL(setTeams, SetError, 1)} >all</button>
            <button className={style} onClick={() => onClickGetALL(setTeams, SetError, 2)}   >opened</button>
            <button className={style} onClick={() => onClickGetALL(setTeams, SetError, 3)}  >closed</button>
          </div>
        </div>

        <div className="mt-6">
          {Error && <p className="text-danger border border-border rounded-md p-3 text-center "  >{Error}</p>}
          {!Error && Teams.length !== 0 &&
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 justify-items-center">
              {Teams.map((Team) => (
                <TeamCard
                  key={Team.id}
                  teamId={Team.id}
                  name={Team.name}
                  imageUrl={Team.imageUrl}
                  category={Team.category}
                  status={Team.status}
                  country={Team.country}
                />
              ))}
            </div>
          }
        </div>

        <div className="mt-6 flex justify-center sm:justify-start">
          <a href="/team/create" className="text-fg-secondary font-mono border p-2 rounded-md border-border hover:bg-surface-hover transition-colors" >Create team</a>
        </div>
      </div>

    </div>
  )
}