import { SERVER_API_URL } from "@/lib/api";
import { notFound } from "next/navigation";


export default async function fetchData(teamId: string){
   const id = decodeURIComponent(teamId);
    
    const res = await fetch(`${SERVER_API_URL}/team/${id}`);
    
    console.log("team fetch status:", res.status);

    if (!res.ok) notFound();

    const data = await res.json();
   
   

}
export async function getMembers(params:string) {
    const id = decodeURIComponent(params);
    
    const res = await fetch(`${SERVER_API_URL}/team/${id}/members`);
    const json = await res.json();
    console.log(json);
}