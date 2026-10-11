'use client'

import { Image } from "lucide-react"

type input = { 
    id?: string;
    name?: string;
    placeHolder?: string;
    textContent?: string;
    forH?: string;
    onFileSelect?: (file: File) => void; 
    previewUrl?: string | null;          
}

export default function InputImage(arg: input) {

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]; 
        if (file) {
            arg.onFileSelect?.(file); 
        }
    };

    return (
        <div className="mt-8 rounded-md bg-bg px-4 py-2 max-w-88 text-sm font-mono border border-dashed border-border">
            <div className="flex gap-5">
                {arg.previewUrl ? (
                    
                    <img
                        src={arg.previewUrl}
                        alt="preview"
                        className="w-10 h-10 rounded object-cover"
                    />
                ) : (
                    
                    <Image className="w-10 h-10 text-fg-muted" strokeWidth={1.5} />
                )}
                <span className="text-fg-secondary text-[12px]">PNG or JPG, square, up to 4MB</span>
            </div>

            <label
                className="flex pb-2 text-fg-secondary border-border border text-[15px] w-29 p-1 rounded-lg cursor-pointer"
                htmlFor={arg.forH}
            >
                {arg.textContent}
            </label>

            <input
                className="absolute -translate-y-12 w-26 h-23 opacity-0 bg-accent"
                onChange={handleChange}
                accept="image/*"
                type="file"          
                placeholder={arg.placeHolder}
                id={arg.id}
                name={arg.name}
              
            />
        </div>
    )
}