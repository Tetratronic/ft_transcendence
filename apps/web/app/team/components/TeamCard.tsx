
import Image from "next/image"
type team = {
    name:string;
    imageUrl: string;

}

export default function TeamCard(Team: team){

    let style = "p-1  rounded-full my-2 text-xs border border-border mx-2 bg-bg-suface-eleveted text-fg- ";

    return (
        <div className=" border-border  text-[12px] gap-5 flex-1 flex-wrap  w-fit
         text-fg-secondary border border-bord p-5 my-5 bg-surface-elevated rounded-lg 
         hover:bg-surface-hover  hover:border-accent hover:-translate-y-1 duration-200 transition-all  shadow   " >
            
            <div className="flex items-baseline flex-2 " >
            
            <Image alt={Team.name} src={Team.imageUrl} width={52} height={52} className="border-2 border-border hover:border-accent rounded-full" />
            
            <div  >

            <img  src="https://flagcdn.com/w40/fr.png" width={33} height={33} alt="Morocco flag" className=" border-2 rounded-lg   ml-4 m-2  "   />
            <span className="py-1 ml-2  font-serif text-fg-secondary truncate " >{Team.name}</span>
            

            </div>

            </div>
            <div className="flex flex-wrap"  ><  span className={style}>pwn</span  > <span className={style} >reverse</span> </div>
            <div className="flex justify-center w-full  mt-3 p-1 " ><span className="border border-border p-1 px-8 rounded-lg bg-surface-raised hover:border-accent hover  " >closed</span></div>
        </div>
    )
}