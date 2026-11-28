

export default function DeleteCard(){
    
    return (
        <div className=" w-full h-50 p-8 mt-8 max-[517]:h-79  bg-[#e8585426] border  border-error  rounded-lg gap-5 ">

            <div><h2 className=" text-error my-2 " >Danger Zone</h2></div>
            <div> <p className=" text-text " >These actions are irreversible. Please be certain.</p> </div>
            <div className="mt-5">
                    <button className=" max-[517]:my-5  text-text border border-border h-10 w-48 mr-5 rounded-md " >deactivate</button>
                <button className="text-error border border-border  rounded-md h-10 w-40" >delete account</button>
            </div>
           
        </div>
    )
}