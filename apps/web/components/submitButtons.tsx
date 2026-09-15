type text = {
    button1: string;
    button2: string;
    onClick: ()=> void;
}
export default  function Buttons(arg: text){


    return (
        <div className=" my-16  ">
            <button className=" border border-border rounded-md p-1 h-10  w-40 bg-accent mr-5 max-[590]:my-5  " onClick={arg.onClick} type="submit">{arg.button1}</button>
            
            <button className="border border-border rounded-md h-10 p-1  w-35 " type="reset">{arg.button2}</button>

        </div>
    );
}