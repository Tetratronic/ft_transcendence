
type input = { 
    id?: string;
    name?: string;
    value?: string;
    placeHolder: string;
    textContent?: string;
    type?:       string;
    forH?: string;
    onChAnge?: (str: string) => void;
}


export default function BioCard(arg: input){


    return (
             <div>
                    <label htmlFor="" className="flex pb-2 pt-3  text-fg-secondary  ">{arg.textContent}</label>
                    <textarea  onChange={(e)=> arg.onChAnge?.( e.target.value)} name={arg.name}  value={arg.value} id={arg.id} placeholder={arg.placeHolder} className="focus:border-accent
                     focus:outline-none focus:ring-accent text-fg-muted 
                      p-2  w-full h-30 rounded-md border bg-bg border-border " ></textarea>
            </div>
    )
}