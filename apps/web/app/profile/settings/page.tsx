
import ImageDisplay from "../../../components/Avatar"
import InputForm from "@/components/InputForm"
import DragInput from "@/components/Draginput"
import DeleteCard from "@/components/DeleteCard"
import SubmitCard from "@/components/submitButtons"
//top - 0 ot put elment to  to 
export default function Setting(){

    return ( 
        <div>
    <div className="  flex m-5 border-b w-full p-3 box-border border-border " >Settings</div>
    <div className="flex justify-center  p-10     " >
            
        <div className=" max-w-160 py-[34xp] px-[24xp]  max-[590]:w-[110%]" ><div className="flex justify-center " >

        <ImageDisplay url="/zoro.webp" name="zel-yama" />
        </div>
            <h6 className="text-1xl mt-10 " >Account</h6>
            <p className=" border-b w-full py-3 border-border font-thin text-xs " >Manage your account credentials and email.</p>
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
                    textContent="Username:"
                    name="username"
                    placeHolder="Username"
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
                            textContent="Change password:"
                            name="Password"
                            placeHolder="Old password"
                            forH="Password"
                            id="Password"
                        />
                    {/* password validation lower case and up case   */}
                    <InputForm 
                            type="password"
                            name="New_password"
                            placeHolder="new password"
                            forH="Password"
                            id="Password" />
                    <InputForm 
                            type="password"
                            name="Confirm_password"
                            placeHolder="Confirm password"
                            forH="OldPassword"
                            id="OldPassword"
                    />
                </div>
                
            </div>
           
            <section>
                <div>
                    <h6 className=" mt-4  " >Profile</h6>
                <p className="border-b w-full py-3 border-border font-thin text-xs " >control what others can see in your profile </p> 
                </div>
                    
                <div>
                <InputForm 
                            type="text"
                            name="displayed_name"
                            textContent="Displayed name"
                            placeHolder="Name"
                            forH="displayed"
                            id="displayed"
                    />
                </div>
                <div>
                    <label htmlFor="" className="flex pb-2 pt-3 " >bio</label>
                    <textarea name="" id="" placeholder="this is your bio" className="w-full h-30 rounded-md " ></textarea>
                </div>

            </section>
            <div>
            <div>
                <label className="" >Team</label>
                <br />
                <input className=" border-2 my-4 w-60 max-[590]:w-full h-9 p-1 border-solid rounded-md " placeholder="You team here " type="text" />
            </div>
        
                    <div>
                    <label className="mr-53" >Country</label>
                    </div>
                <select className=" p-1 w-60 max-[590]:w-full h-9 rounded-md border-2  mb-23 border-solid  " name="" id="">
                    <option value="">United States</option>  
                     <option value="">United States</option>  
                      <option value="">United States</option>        
                       <option value="">United States</option>  
                        <option value="">United States</option>  
                </select>
           
            </div>
                    <div className="my-19" >
                        <div>
                        Notifications
                        <p className="border-b w-full py-3 border-border font-thin text-xs">Choose what notifications you receive.</p>
                        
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
                        role="CTF reminders"
                        opera="Get reminded before registered CTFs start"
                        />
                   
                            <DragInput
                        role="Friend request alerts"
                        opera="Notify when someone sends a friend request"
                        />

                        <div>
                            <h2 className="mt-19">Privacy</h2>
                            <p className="border-b w-full py-3 border-border font-thin text-xs">Control your visibility and data sharing.</p>
                          
                            <div>
                                <label className="block my-2" htmlFor="">Profile visibility</label>
                                <select className="  h-10 w-full border-2 rounded-md p-2 border-border " name="" id="">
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

                        <SubmitCard/>
                    </div>
            </form>
        </div>
        

    </div>
    </div>)
}