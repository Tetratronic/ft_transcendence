type arg = {
    role:string;
    opera: string
}

export default function DragInput(arg: arg){
    return (
        <div className=" my-3">
            <div className=" h-2   w-full " >{arg.role}</div>
        <div className=" w-12 h-6 rounded-2xl  flex float-right  bg-red-300  " >
            <div className="w-4 h-4 bg-blue-200 m-1 rounded-3xl">

        </div>
        </div>
         <p className="border-b flex pb-2  w-full border-border font-thin text-xs" >{arg.opera}</p>
        

        </div>
        

    )
}