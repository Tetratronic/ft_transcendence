
import ImageDisplay from "../../../components/Avatar"
import InputForm from "@/components/InputForm"
import DragInput from "@/components/Draginput"
import DeleteCard from "@/components/DeleteCard"
//top - 0 ot put elment to  to 
export default function Setting(){

    return (<div className="flex justify-center       " >
            
        <div className=" max-w-160 py-[34xp] px-[24xp]" ><div className="flex justify-center " >

        <ImageDisplay url="/zoro.webp" name="zel-yama" />
        </div>
            <h6 className="text-2xl" >account</h6>
            <hr className=" my-5.5" />
            <form action="/profile" method="POST" >
                
            <div>
               <InputForm 
                    type="email"
                    textContent="Email Address:"
                    name="Email"
                    placeHolder=" User Email"
                    forH="Email"
                    id="Email"
               />
               
            </div>
            <div className=" font-bold " >
                {/* <label htmlFor="username">Username:</label>
                <br />
                <input type="text" maxLength={32} id="username" minLength={3}   /> */}
                    <InputForm 
                    type="text"
                    textContent="username:"
                    name="username"
                    placeHolder="username"
                    forH="username"
                    id="username"
               />
            </div>
            <div className=" font-bold " >
                {/* <label htmlFor="">change password</label> */}
                <div>
                    {/* <input type="password" placeholder="current password" />  */}
                        <InputForm 
                            type="password"
                            textContent="change password:"
                            name="password"
                            placeHolder="old password"
                            forH="Password"
                            id="Password"
                        />
                    {/* password validation lower case and up case   */}
                    <InputForm 
                            type="password"
                            name="new_password"
                            placeHolder="new password"
                            forH="Password"
                            id="Password" />
                    <InputForm 
                            type="password"
                            name="confirm_password"
                            placeHolder="confirm password"
                            forH="oldPassword"
                            id="oldPassword"
                    />
                </div>
                
            </div>
           
            <section>
                <div>
                    <h2 className="text-2xl mt-4" >profile</h2>
                </div>
                <p className="h-6 font-thin " >control what others can see in your profile </p> 
                        <hr className=" my-5.5" />
                <div>
                <InputForm 
                            type="text"
                            name="displayed_name"
                            textContent="displayed name"
                            placeHolder="name"
                            forH="displayed"
                            id="displayed"
                    />
                </div>
                <div>
                    <label htmlFor="" className="flex pb-2 pt-3 " >bio</label>
                    <textarea name="" id="" placeholder="this is your bio" className="w-120 h-30 rounded-md " ></textarea>
                </div>

            </section>
            <div>

                    <div>
                    <label className="mr-53" >country</label>
                     <label className="" >team</label>

                    </div>
                <select className=" p-1 w-60 h-9 rounded-md border-2  mr-3 border-solid  " name="" id="">
                    <option value="">United States</option>  
                     <option value="">United States</option>  
                      <option value="">United States</option>        
                       <option value="">United States</option>  
                        <option value="">United States</option>  
                </select>
            
                <input className="ml-4 border-2 w-60 h-9 p-1 border-solid rounded-md " placeholder="You team here " type="text" />
        
            </div>
                    <div className="my-19" >
                        <div>
                        Notifications
                        <p className="my-4">Choose what notifications you receive.</p>
                        <hr className="my-3" />
                        </div>
                           <DragInput
                        role="Email notifications"
                        opera="Receive email digests for important activity"
                        />
                           <DragInput
                        role="Push notifications"
                        opera="Browser push notifications for real-time alerts"
                        />
                       <DragInput
                        role="CTF reminderss"
                        opera="Get reminded before registered CTFs start"
                        />
                   
                            <DragInput
                        role="Friend request alerts"
                        opera="Notify when someone sends a friend request"
                        />

                        <div>
                            <h2 className="mt-19">Privacy</h2>
                            <p>Control your visibility and data sharing.</p>
                            <hr className="my-3" />
                            <div>
                                <label className="block my-2" htmlFor="">Profile visibility</label>
                                <select className="  h-10 w-120 border-2 rounded-md p-2 border-border " name="" id="">
                                    <option value="" >Public — Anyone can view your profile</option>
                                    <option>Friends only — Only friends can view your profile</option>
                                </select>
                            </div>
                       

                        </div>
                        <DragInput
                        role="Show email on profile"
                        opera="Allow others to see your email address"
                        />
                        <DragInput 
                        role="Show email on profile"
                        opera="Allow others to see your email address"
                        />
                       <div>
                        <DeleteCard/>
                        </div> 
                    
                    </div>
            </form>
        </div>
        

    </div>)
}