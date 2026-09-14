type arg = {
    role:string;
    opera: string
}

export default function DragInput(arg: arg){
    return (
        <div className=" my-3">
            <div className=" h-2   w-full text-fg  " >{arg.role}</div>
        <div className=" w-12 h-6 rounded-2xl  flex float-right  bg-accent  " >
            <div className="w-4 h-4 bg-blue-200 m-1 rounded-3xl">

        </div>
        </div>
         <p className="border-b flex pb-1  w-full border-border text-fg-secondary   text-xs" >{arg.opera}</p>
        

        </div>
        

    )
}