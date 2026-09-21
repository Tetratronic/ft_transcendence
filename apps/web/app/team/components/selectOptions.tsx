
import { useState } from "react"
export default function SelectOption(){

    const [value, setValue] = useState(false);

    return (
        <div>
            <select name="" id="" className="mt-5 text-fg-secondary  border border-border p-2 rounded-lg" color="black" >
                <option onClick={()=>(setValue(false))}>closed</option>
                <option onClick={()=>(setValue(true))}>opened</option>
            </select>
        </div>
    )
}