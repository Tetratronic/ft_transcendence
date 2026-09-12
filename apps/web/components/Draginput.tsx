type arg = {
    role:string;
    opera: string
}

export default function DragInput(arg: arg){
    return (
        <div>
            <div className="my-2" >{arg.role}</div>
        <div className="float-right flex h-7 w-12 border border-border-strong" >
            <div className="m-1 h-5 w-5 bg-accent">

        </div>
        </div>
         <p>{arg.opera}</p>
        <hr className="my-3" />

        </div>
        

    )
}