'use client'
import ImageDisplay from "../../../components/Avatar"
import InputForm from "@/components/InputForm"
import DragInput from "@/components/Draginput"
import DeleteCard from "@/components/DeleteCard"
import SubmitCard from "@/components/submitButtons"
//top - 0 ot put elment to  to 
export default function Setting(){

    async function SubmitData(dataForm: FormData) {
        console.log(dataForm)
        let name = dataForm.get("Email")
        console.log("hello world")
        for (const [key, value] of dataForm.entries()) {
            console.log(key, ':', value)
            }
    }
    return ( 
        <div>
    <div className="  fixed bg-bg  border-b w-full p-3  border-border text-[18xp] font-display   " >Settings</div>
    <div className="flex justify-center  p-10     " >
            
        <div className=" max-w-160 py-[34xp] px-[24xp]  max-[590]:w-[110%]" ><div className="flex justify-center " >

      
        </div>
            <h6 className="text-1xl mt-10 font-display text-fg  " >Account</h6>
            <p className=" border-b w-full py-3 border-border text-fg-secondary text-xs   " >Manage your account credentials and email.</p>
            <form action={SubmitData} >
                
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
               
                <div>
                   
                        <InputForm 
                            type="password"
                            textContent="Change password:"
                            name="Password"
                            placeHolder="Old password"
                            forH="Password"
                            id="Password"
                        />
                  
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
                    <h6 className=" mt-4 font-display text-fg  " >Profile</h6>
                <p className="border-b w-full py-3 border-border text-fg-muted text-xs " >control what others can see in your profile </p> 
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
                    <label htmlFor="" className="flex pb-2 pt-3  text-fg-secondary  ">bio</label>
                    <textarea  name="bio"  id="" placeholder="this is your bio" className="focus:border-accent focus:outline-none focus:ring-accent text-fg-muted  p-2  w-full h-30 rounded-md border border-border " ></textarea>
                </div>

            </section>
            <div>
            <div>
                <label className="" >Image</label>
                <br />
                <input className=" border border-border my-4 w-23  h-9 p-1  rounded-md  bg-accent " name="image" placeholder="You team here " type="image" />
            </div>
        
                    <div>
                    <label className="mr-53 " >Country</label>
                    </div>
                <select className=" p-1 w-60  h-9 rounded-md focus:border-accent  bg-bg mb-23 border border-border " name="country" id="">
                    <option value="United States">United States</option>  
                     <option value="Morroco">Morocco</option>  
                      <option value="India">India</option>        
                       <option value="Egypt">Egypt</option>  
                        <option value="Iran">Iran</option>  
                </select>
           
            </div>
                    <div className="my-19" >
                        <div className="font-display text-fg ">
                        Notifications
                        <p className="border-b w-full py-3 border-border text-fg-secondary  font-thin text-xs">Choose what notifications you receive.</p>
                        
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
                            <p className="border-b w-full py-3 border-border   text-fg-muted">Control your visibility and data sharing.</p>
                          
                            <div>
                                <label className="block my-2 font-display text-fg " htmlFor="">Profile visibility</label>
                                <select className="  h-10 w-full border-2 rounded-md p-2 border-border bg-bg " name="Profile_visibility" id="">
                                    <option value="Public" >Public — Anyone can view your profile</option>
                                    <option value="private">Friends only — Only friends can view your profile</option>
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