
'use client'
import InputForm from "@/components/InputForm";
import BioCard from "@/components/bioCard";
import InputImage from "@/components/inputImage";
import SpecializationMultiSelect from "../components/checkboxChoices";
import SubmitCard from "@/components/submitButtons"
import CountrySelect from "../components/countrySelection"
import SelectOption from "../components/selectOptions";
import { useState } from "react";
import { AwardIcon } from "lucide-react";

// type input = { 
//     id?: string;
//     name?: string;
//     value?: string;
//     placeHolder: string;
//     textContent?: string;
//     type?:       string;
//     forH?: string;
// }
 
export default function createTeaPage(){

   const [FormValue, SetFormInfo] =  useState({
        name: "",
        bio: "",
        category: "",
        image: null as string | null 

    })
    function handleForm(field: string, value : any){
        SetFormInfo((prev)=>({...prev, [field]: value}));
    }
    async function handleSubmit(e: React.FormEvent<HTMLFormElement>){
          e.preventDefault();
 
            
        const formData = new FormData();
        formData.append('name', FormValue.name);
        console.log(FormValue);
        formData.append('bio', FormValue.bio);
        formData.append('category', FormValue.category);
        console.log("form data", formData);
        console.log("imageUrl", JSON.stringify(formData))
        if  (FormValue.image) {
            formData.append('image', FormValue.image);
        }
          
          try {
              const response  = await fetch("http://localhost:3001/team/create",
                {
                    method: "POST",
                    credentials: "include",
                    body: formData 
                }
              )
              const json = await response.json()
              console.log(json);
              if (response.ok){
                <div>the team create secussfully </div>
              }
        }
        catch(error){
            console.log("error in create team ", error);
        }
    

          }
    return (
        <div className="   flex justify-center  top-1.5 p-20 "  >
            <form onSubmit={handleSubmit} className="w-[60vh]      p-3 bg-surface-elevated border border-border " > 
                <InputForm 
                
                onChange={(value:string)=>( handleForm("name", value) )}
                name="name"
                placeHolder="TeamName"
                value={FormValue.name}
                type="text"
                textContent="Team Name"
                
                />
                                <InputForm 

                onChange={(value:string)=>( handleForm("category", value) )}                
                name="category"
                placeHolder="category"
                value={FormValue.category}
                type="text"
                textContent="category"
                
                />
                <BioCard placeHolder="Team bio" 
                
                textContent="Team Bio"
                onChAnge={(str:string)=> handleForm("bio", str)}
                value={FormValue.bio} />
                
          
                <SpecializationMultiSelect/>
                <InputForm
                textContent="invite friends "
                value="text"
                name="friends"
                type="text"
                id="friends"
                placeHolder="search by username"
                />
                <InputForm
                textContent="categories "
                value="categories"
                name="category"
                type="text"
                id="category"
                placeHolder="put category"
                />
                <InputImage placeHolder="put image"
                textContent="upload image"
                type="file"  
                id="image"  
                
                forH=""
                />
                <CountrySelect/>
                <SelectOption/>
                <SubmitCard  button1="Create Team" button2="Cancel"  />
            </form>

        </div>
    )

}