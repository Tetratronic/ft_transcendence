
import Image from "next/image"
type team = {
    name:string;
    imageUrl: string;
}

export default function TeamCard(Team: team){


    return (
        <div className="flex gap-5 w-[60%] 
         text-fg-secondary border border-bord p-3 m-3 bg-surface-elevated rounded-lg 
         hover:bg-surface-hover border-box transition-all  ml-55 " >
            <Image alt={Team.name} src={Team.imageUrl} width={42} height={42} />
            <span className="py-3 " >{Team.name}</span>
        </div>
    )
}