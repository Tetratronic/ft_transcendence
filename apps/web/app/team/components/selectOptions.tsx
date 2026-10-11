
import { useState } from "react"

export default function SelectOption({func} : {func: (str:string, value: any)=>void}){

    const [value, setValue] = useState(false);

    return (
        <div className="mt-5 max-w-99">
            <label className="block mb-1.5 text-sm text-fg-secondary">Status</label>
            <select
                value={value ? "opened" : "closed"}
                onChange={(e) => {
                    const isOpen = e.target.value === "opened";
                    setValue(isOpen);
                    func("status", isOpen);
                }}
                className="w-full px-3 py-2 text-fg-secondary bg-bg border border-border rounded-lg
                cursor-pointer focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent
                hover:border-accent-hover transition-colors"
            >
                <option value="closed">Closed</option>
                <option value="opened">Opened</option>
            </select>
        </div>
    )
}