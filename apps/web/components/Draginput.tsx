type arg = {
    role:string;
    opera: string
}

export default function DragInput(arg: arg){
    return (
        <div>
            <div className="my-2 w-full p-1  " >{arg.role}</div>
        <div className=" w-12 h-7 rounded-2xl  flex float-right  bg-red-300  " >
            <div className="w-5 h-5 bg-blue-200 m-1 rounded-3xl">

        </div>
        </div>
         <p>{arg.opera}</p>
        <hr className="my-3" />

        </div>
        

    )
}