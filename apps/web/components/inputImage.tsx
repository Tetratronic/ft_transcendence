'use client'

import { Image } from "lucide-react"

type input = { 
    id?: string;
    name?: string;
    value?: string;
    placeHolder: string;
    textContent?: string;
    type?:       string;
    forH?: string;
    SetValue?: (str: string)=> void;
}

export default function InputImage(arg:input){


    return (
          <div className="   mt-8 rounded-md bg-bg  px-4 py-2 text-sm font-mono border border-dashed border-border   ">  
          <div className="flex gap-5" >
             <Image className="w-10 h-10 text-fg-muted" strokeWidth={1.5} />
             <span className="text-fg-secondary text-[12px]">PNG or JPG, square, up to 4MB</span>

          </div>
            <label className="   flex pb-2 text-fg-secondary border-border border text-[15px] w-29 p-1 rounded-lg cursor-pointer" htmlFor={arg.forH}>{arg.textContent}</label>
            <input className=" absolute -translate-y-12 w-26 h-23 opacity-0 bg-accent  " onChange={(e)=>{arg.SetValue?.(e.target.value)}}  accept={"image/*"} type={arg.type} placeholder={arg.placeHolder} value={arg.value} id={arg.id} name={arg.name}   />
        </div>
    )

}