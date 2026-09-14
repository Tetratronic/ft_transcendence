
type input = { 
    id?: string;
    name?: string;
    value?: string;
    placeHolder: string;
    textContent?: string;
    type?:       string;
    forH?: string;
}

export default function InputFrom(arg: input){

    return (
        <div className=" gap-1.5 pt-2 text-primary ">  
            <label className="   flex pb-2 text-fg-secondary  " htmlFor={arg.forH}>{arg.textContent}</label>
            <input className="  focus:border-accent focus:outline-none focus:ring-accent focus:shadow-glow focus:shadow-accent  rounded-md border border-border  bg-bg p-4 py-[10xp] px-[14xp] w-full h-10 text-fg-muted  " type={arg.type} placeholder={arg.placeHolder} value={arg.value} id={arg.id} name={arg.name}   />
        </div>
    )
}