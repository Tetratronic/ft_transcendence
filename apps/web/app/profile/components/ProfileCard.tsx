import Image from "next/image"
type info = {
    name: string, 
    imageUrl: string,
    bio:string,
    userName:string,
    postCount?: number,
    followers?: number,
    following?: number,


}

export default function ProfileCard(arg: info){

    return(
        <div className=" border rounded-md border-border bg-surface-elevated p-4 w-[68%] m-4 " >
            <div>
                 <button className="  relative float-right text-[10px] rounded-md w-17 text-text bg-accent hover:bg-accent-hover  p-1 font-light " >Edit Profile</button>
            </div>
            <div className="flex" >
                <div ><Image className=" m-1 rounded-full " src={arg.imageUrl} alt={arg.name} width={70} height={52} /></div>
            <div className="p-1  truncate   " >
               
                <div className="text-[70%]" >{arg.userName}</div> 
                <div className=" text-xs text-fg-secondary  text-[60%]" >@{arg.name}</div>
            </div >
            </div>  
            <div className="text-xs w-full  text-fg-secondary " >{arg.bio}</div>
            
            <div className="flex justify-around  w-full my-2 rounded-md " >
                <div>555
                    <span className="flex m-0 text-xs text-fg-secondary font-display " >post</span>
                </div>
                <div>2.1k
                    <span className="flex m-0 text-xs text-fg-secondary font-display "  >Followers</span>
                </div>
                   <div>312
                    <span className="flex m-0 text-xs font- text-fg-secondary font-display " >Following</span>
                </div>
              
            </div>
        </div>
    )
}


