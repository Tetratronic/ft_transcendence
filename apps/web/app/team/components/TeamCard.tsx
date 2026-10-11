import { API_URL } from "@/lib/api";
import Img from "next/image"
import Link from "next/link"
import {Image, Globe} from "lucide-react"

type team = {
    teamId: string;
    name:string;
    imageUrl: string;
    category: string[];
    status: false;
    country: string;


}

export default function TeamCard(Team: team){

    let style = "px-2.5 py-1 rounded-full text-[11px] font-medium border border-border bg-surface text-fg-secondary whitespace-nowrap";

    return (
        <Link href={`team/${encodeURIComponent(Team.teamId)}`} className="flex flex-col text-[12px] w-full sm:w-72
         text-fg-secondary border border-border p-4 bg-surface-elevated rounded-xl
         hover:bg-surface-hover hover:border-accent hover:-translate-y-1 duration-200 transition-all shadow-sm hover:shadow-md cursor-pointer" >

            <div className="flex items-center gap-3" >
            {
                Team.imageUrl ? <img alt={Team.name} src={`${API_URL}/avatar/${Team.imageUrl}`} width={52} height={52} className="border-2 border-border rounded-full object-cover shrink-0" /> :
                <Image  width={52} height={52} className="border-2 border-border rounded-full p-2 shrink-0" />
            }

            <div className="flex items-center gap-2 min-w-0" >
                {
                    Team.country ? <img  src={`https://flagcdn.com/w40/${Team.country.toLowerCase()}.png`} width={28} height={28} alt={`${Team.country} flag`} className="border-2 border-border rounded-md shrink-0 object-cover"   /> :
                    <Globe width={28} height={28} className="border-2 border-border rounded-md shrink-0 p-1 text-fg-muted" />
                }

                <span className="font-serif text-[15px] font-semibold text-fg truncate" >{Team.name}</span>
            </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-3" >
            {
                Team.category.map((item)=>(
                    <span key={item} className={style} >{item} </span>
                ))
            }
            </div>

            <div className="flex justify-center w-full mt-4" >
                <span className="text-[11px] font-medium border border-border py-1 px-6 rounded-full bg-surface-raised hover:border-accent transition-colors" >{Team.status  ? <span className="text-accent">● opened</span> : <span className="text-fg-muted">● closed</span> } </span>
            </div>
        </Link>
    )
}