'use client'
import { useState } from "react";


type input = { 
    id?: string;
    name?: string;
    value?: string;
    placeHolder: string;
    textContent?: string;
    type?:       string;
    forH?: string;
}
function HandleClick(){
    alert(333)
}
export default function InputImage(arg:input){

    const [name, setName] = useState("")
    return (
          <div className=" inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white cursor-pointer hover:bg-slate-700 focus-within:ring-2 focus-within:ring-slate-900 focus-within:ring-offset-2 ">  
            <label className="   flex pb-2 text-fg-secondary  " htmlFor={arg.forH}>{arg.textContent}</label>
            <input className="  sr-only   " onChange={(e)=>{setName(e.target.value)}}  accept={"image/*"} type={arg.type} placeholder={arg.placeHolder} value={name} id={arg.id} name={arg.name}   />
        </div>
    )

}