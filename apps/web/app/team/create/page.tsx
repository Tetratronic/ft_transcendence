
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
import { Esteban } from "next/font/google";
import { json } from "stream/consumers";
import { validateHeaderName } from "http";
import { fromEvent } from "rxjs";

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
        image: "", 
        status: false,
        ranking: "",
        country: "",
        requirement: "",
        category: []  , 
    })
    function handleForm(field: string, value : any){
        SetFormInfo((prev)=>({...prev, [field]: value}));
    }
    async function handleSubmit(e: React.FormEvent<HTMLFormElement>){
          e.preventDefault();
 
            
        // const formData = new FormData();
        // if (FormValue.image){
        //     formData.append('image', JSON.stringify(FormValue.image));
        // }
        // formData.append('name', FormValue.name);
        // console.log("value of handle submit\n", FormValue);
        // formData.append('bio', FormValue.bio);
        // formData.append('category', JSON.stringify(FormValue.category));
        // formData.append('ranking', FormValue.ranking);
        // formData.append('requirement', FormValue.requirement);
        // // console.log("form data", formData);
        // // console.log("imageUrl", JSON.stringify(formData));
        // if  (FormValue.image) {
        //     formData.append('image', FormValue.image);
        // }
            const payload = {
            name: FormValue.name,
            bio: FormValue.bio,
            category: FormValue.category,       // plain array — no need to stringify inside JSON
            ranking: FormValue.ranking,
            requirement: FormValue.requirement,
            image: FormValue.image,  
            country: FormValue.country,
            status: FormValue.status       // the uploaded image's URL/filename string
        };
        console.log(JSON.stringify(payload) )
          
          try {
              const response  = await fetch("http://localhost:3001/team/create",
                {
                    method: "POST",
                    credentials: "include",
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload) 
                }
              )
              const json = await response.json()
              alert(json.message);
             
              console.log(json);
              if (response.ok){
                alert("team create suc" )
               
              }
        }
        catch(error){
            console.log("error in create team ", error);
        }
    

    }
    async function submitTheImage(file: File) {

        const form  = new FormData()
        
     
        form.append("image", file);

        try{

            const response = await fetch("http://localhost:3001/avatar", {
                method: "POST",
                body: form
            })
            if (response.ok){

                const json = await response.json();
              
                handleForm("image", json.url );
            }
            else{
                console.log("error in request ");
                throw new Error("Error in submit image")
            }

        }
        catch(error){
            console.log("log error", error);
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
                <BioCard

                onChAnge={(value:string)=>( handleForm("requirement", value) )}                
                name="requirement"
                placeHolder="requirements for people to join team "
                value={FormValue.requirement}
                type="text"
                textContent="requirements"
                
                />
                <BioCard placeHolder="Team bio" 
                
                textContent="Team Bio"
                onChAnge={(str:string)=> handleForm("bio", str)}
                value={FormValue.bio} />
                
          
                <SpecializationMultiSelect
                setArray={handleForm}
                />
                <InputForm
                textContent="invite friends "
                value="text"
                name="friends"
              
                type="text"
                id="friends"
                placeHolder="search by username"
                />
                <InputForm
                textContent="ranking "
                value={FormValue.ranking}
                name="ranking"
                onChange={(str: string)=> handleForm("ranking", str)}
                type="text"
                id="ranking"
                placeHolder="put ctf time ranking"
                />
                <InputImage placeHolder="put image"
                textContent="upload image"

                id="image"  
                onFileSelect={submitTheImage}
                forH=""
                />
                <CountrySelect func={handleForm}/>
                <SelectOption func={handleForm} />
                <SubmitCard  button1="Create Team" button2="Cancel"  />
            </form>

        </div>
    )

}