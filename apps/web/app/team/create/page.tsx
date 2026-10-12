'use client'
import { API_URL } from "@/lib/api";
import InputForm from "@/components/InputForm";
import BioCard from "@/components/bioCard";
import InputImage from "@/components/inputImage";
import SpecializationMultiSelect from "../components/checkboxChoices";
import SubmitCard from "@/components/submitButtons"
import CountrySelect from "../components/countrySelection"
import SelectOption from "../components/selectOptions";
import { useState } from "react";
import { redirect } from "next/navigation";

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

    const [imageUploaded, setImageUploaded] = useState(false); // 👈 new
    const [imageError, setImageError] = useState<string | null>(null); // 👈 new
    // const [redire, setRedire] = userState(false);
    function handleForm(field: string, value : any){
        SetFormInfo((prev)=>({...prev, [field]: value}));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>){
          e.preventDefault();

            const payload = {
            name: FormValue.name,
            bio: FormValue.bio,
            category: FormValue.category,
            ranking: FormValue.ranking,
            requirement: FormValue.requirement,
            image: FormValue.image,  
            country: FormValue.country,
            status: FormValue.status
        };
        console.log(JSON.stringify(payload) )
          
          try {
              const response  = await fetch(`${API_URL}/team/create`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload) 
                }
              )
              const json = await response.json()
            //   alert(json.message);
              console.log(json);
              if (response.ok){
                // alert("team create secussfully ")
                redirect("/team")
               
              }
        }
        catch(error){
            console.log("error in create team ", error);
        }
    }

    async function submitTheImage(file: File) {

        const form  = new FormData()
        form.append("image", file);
        setImageUploaded(false); 
        setImageError(null);      

        try{
            const response = await fetch(`${API_URL}/avatar`, {
                method: "POST",
                body: form
            })
            if (response.ok){
                const json = await response.json();
                handleForm("image", json.url );
                setImageUploaded(true); // 👈 flip flag on success
            }
            else{
                console.log("error in request ");
                setImageError("Upload failed, please try again"); // 👈 show a message on failure too
                throw new Error("Error in submit image")
            }
        }
        catch(error){
            console.log("log error", error);
            setImageError("Upload failed, please try again"); // 👈 covers network errors
        }
    }

    return (
        <div className="   flex justify-center  top-1.5 w-full  p-8  "  >
            <form onSubmit={handleSubmit} className="w-1/2   max-w-[1000]  max-[600px]:w-screen   p-3 bg-surface-raised border border-border " > 
                <InputForm 
                check={true}
                onChange={(value:string)=>( handleForm("name", value) )}
                name="name"
                placeHolder="TeamName"
                value={FormValue.name}
                type="text"
                textContent="Team Name"
                />
                <BioCard
                check={false}
                onChAnge={(value:string)=>( handleForm("requirement", value) )}                
                name="requirement"
                placeHolder="requirements for people to join team "
                value={FormValue.requirement}
                type="text"
                textContent="requirements"
                />
                <BioCard placeHolder="Team bio" 
                check={true}
                textContent="Team Bio"
                onChAnge={(str:string)=> handleForm("bio", str)}
                value={FormValue.bio} />

                <SpecializationMultiSelect
                setArray={handleForm}
                />
                <InputForm
                check={false}
                textContent="invite friends "
                value="text"
                name="friends"
                type="text"
                id="friends"
                placeHolder="search by username"
                />
                <InputForm
                check={true}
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

                {/* 👇 the actual pop-up/message */}
                {imageUploaded && (
                    <p className="mt-2 text-sm text-success">✓ Photo uploaded successfully</p>
                )}
                {imageError && (
                    <p className="mt-2 text-sm text-danger">{imageError}</p>
                )}

                <CountrySelect func={handleForm} country={FormValue.country} />
                <SelectOption func={handleForm} />
                <SubmitCard  button1="Create Team" button2="Cancel"  />
            </form>

        </div>
    )
}