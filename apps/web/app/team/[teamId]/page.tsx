


import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Image as ImageIcon, Globe } from "lucide-react"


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
}

// change this to the path where your NestJS serves uploaded images
const IMAGE_BASE = "http://localhost:3001/avatar/"

export default async function ProfileCardTeam({
    params,
}: {
    params: Promise<{ teamId: string }>   
}) {
    
    const { teamId } = await params;
    const id = decodeURIComponent(teamId);
    
    const res = await fetch(`http://localhost:3001/team/${id}`);
    console.log("team fetch status:", res.status);

    if (!res.ok) notFound();

    const data = await res.json();
   
    const team: Team | undefined = Array.isArray(data) ? data[0] : data;

    if (!team) notFound();

    return (
        <div className="mt-10 flex flex-col items-center flex-wrap">
            <div className="w-[80%] flex text-fg-secondary">
                <ChevronLeft className="w-3 h-3 translate-y-1.5 mx-1" />
                <Link className="font-serif underline underline-offset-auto" href="/team">
                    back to team
                </Link>
            </div>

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
                            className="border-2 flex ml-auto rounded-lg m-2"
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

            <div className="w-[80%] mt-2 gap-2 h-140 flex">
                <div className="h-full w-1/3 p-2 border bg-surface-raised text-fg-secondary">
                    <div className="m-2">
                        <label className="font-serif m-1" >About</label>
                        <p className="border border-border rounded-md p-2 font-mono" >{team.bio}</p>
                    </div>
                    <div className="m-2 border-b border-border p-1 ">
                        <label className="font-serif" >ranking</label>
                        <span className="ml-auto float-right  ">#{team.ranking ?? "-"}</span>
                    </div>
                    <div className="m-2 border-b border-border p-1">
                        <label className="font-serif" >members</label>
                        <span className="ml-auto float-right">{team.members?.length ?? 1}</span>
                    </div>
                    <div className="m-2 border-b border-border p-1">
                        <label className="font-serif" >status</label>
                        <span className="ml-auto float-right">{team.status ? "opened" : "closed"}</span>
                    </div>
                    <div className="m-2 border rounded-md  border-border p-1">
                        <label>requirement to join</label>
                        <p>{team.requirement}</p>
                    </div>
                </div>
                <div className="h-full flex-1 border">hi</div>
            </div>
            <div>
                {/* {team.id &&  console.log(team.id)} */}
                <Link href={`${team.id}/settings`} >settings</Link>
            </div>
        </div>
    );
}