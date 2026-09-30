
import { Search, X } from "lucide-react";
import { useState } from "react";
type InputProps = {
  id?: string;
  name?: string;
  value?: string;
  placeHolder: string;
  textContent?: string;
  type?: string;
  forH?: string;
  onChange?: (value: string) => void;
  check: boolean;
};

export default function InputFrom({
  id,
  name,
  value = "",
  placeHolder,
  textContent,
  type = "text",
  forH,
  check,
  onChange,
}: InputProps) {

    const [val, setValue] = useState("");
    function handleEvent(str:string){
        setValue(str)
        onChange?.(str);
    }
  return (
    <div className="relative flex items-center mt-9  text-[11px] w-full  flex-1 gap-1.5 pt-2 text-primary">
      {textContent && (
        <label className=" absolute top-[-15] text-fg-secondary text-[11px] pb-2 font-mono" htmlFor={forH}>{textContent}</label>
      )}

      <Search className="absolute left-3 top-1/2 -translate-y-1/5 w-3.5 h-3.5 text-fg-secondary pointer-events-none" />

      <input  
        required={check}
        className="h-8 w-99 pl-9 pr-9 py-2 rounded border border-border-strong bg-surface text-fg focus:outline-none focus:border-accent"
        type={type}
        placeholder={placeHolder}
        value={val}
        id={id}
        name={name}
        onChange={(e)=>handleEvent(e.target.value)}
      />

      {val && (
        <button
          type="button"
            onClick={() => handleEvent("")}
          className="absolute right-3 top-1/2 -translate-y-1/4 text-fg-secondary hover:text-fg"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}