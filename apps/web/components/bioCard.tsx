
type input = { 
    id?: string;
    name?: string;
    value?: string;
    placeHolder: string;
    textContent?: string;
    type?:       string;
    forH?: string;
    check: boolean;
    onChAnge?: (str: string) => void;
}

export default function BioCard(arg: input){


    return (
             <div className=" w-full max-w-xl ">
                    <label htmlFor="" className="flex pb-2 pt-3  text-fg-secondary  ">{arg.textContent}</label>
                    <textarea   required={arg.check} onChange={(e)=> arg.onChAnge?.( e.target.value)} name={arg.name}  value={arg.value} id={arg.id} placeholder={arg.placeHolder} className="focus:border-accent
                     focus:outline-none focus:ring-accent text-fg-muted 
                      p-2  w-full h-24 sm:h-30 rounded-md border bg-bg border-border " ></textarea>
            </div>
    )
}