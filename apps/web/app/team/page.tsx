"use client"
import { AwardIcon } from "lucide-react"
import TeamCard from "./components/TeamCard"
import { SearchInput } from "./components/searchInput"
import InputFrom from "@/components/InputForm"
import { useState } from "react"
const func = (str: string)=>{

}
 const   onClickGetALL = async  ( SetTeams:( data:any[])=>void, SetError: (str: string | null)=>void  )=>{

  try{
    const response = await fetch("http://localhost:3001/team/all")
    if (!response.ok){
      throw  new Error(`Error ${response.status}`);
    }
    const json = await response.json();

    SetTeams(json);
    SetError(null);

  }
  catch(error){
    SetError("Error i can't find teams or inter error server ");
    console.log(error);
  }
  
  

}

export default function TeamProfile(){

  const [Teams, setTeams] = useState<any[]>([]);
  const [Error, SetError] = useState<string | null>("");

  var style = " p-2 border-border border bg-surface-raised hover:bg-accent  rounded-md  "
    return (
    <div className="flex justify-center  h-screen  mt-33 " >
      <div className=" w-[56%] " >
        <h1 className="text-fg-muted font-sans text-xs">teams tap search </h1>
        <h1 className="text-fg text-2xl font-mono font-semibold " >palce where you can find team </h1>
        <InputFrom placeHolder="search"
        value=""
        />
      
        <div className="flex justify-around mt-6 " > 
          <button className={style} onClick={()=>onClickGetALL(setTeams, SetError)} >all</button>
          <button className={style}  >opened</button>
          <button className={style}  >closed</button>
        </div>
        <div  >
          <TeamCard
          name="Order of the Overflow dddd "
          imageUrl="/zoro.webp"
          />
        </div>
        <div>
          {Error && <p className="text-danger border border-border p-3 "  >{Error}</p> }
          {!Error  && Teams.length !== 0 &&  
            Teams.map((Team)=>(
              <div key={Team.id} className=" w-44 h-23 bg-surface-raised  " >
                <span key={Team.id}>Team bio {Team.bio}</span>
                <span key={Team.id}>Team id {Team.id} </span>
                <span key={Team.id}>Team name {Team.name}</span>
                <span key={Team.id}>Team category{Team.category}</span>
                
              </div>
            ))
          }
        </div>
        <div>
          <a href="/team/create" className="text-fg-secondary font-mono border p-1 rounded-md  border-border hover:bg-surface-hover  top-[-1]  " >Create team</a>
        </div>
      </div>

    </div>
    )
}