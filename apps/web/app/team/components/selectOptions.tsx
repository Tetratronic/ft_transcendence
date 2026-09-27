
import { useState } from "react"
export default function SelectOption({func} : {func: (str:string, value: any)=>void}){

    const [value, setValue] = useState(false);

    return (
        <div>
            <select name="" id="" className="mt-5 text-fg-secondary  border border-border p-2 rounded-lg" color="black" >
                <option onClick={()=>(func("status", false))}>closed</option>
                <option onClick={()=>(func("status", true))}>opened</option>
            </select>
        </div>
    )
}