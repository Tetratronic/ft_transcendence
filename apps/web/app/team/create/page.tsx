
import InputFrom from "@/components/InputForm";
import BioCard from "@/components/bioCard";
import InputImage from "@/components/inputImage";
import SpecializationMultiSelect from "../components/cheboxChoices";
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


    return (
        <div className="   flex justify-center  top-1.5 p-20 "  >
            <form action="" className="w-[40%] p-3 bg-surface-elevated border border-border " > 
                <InputFrom 
                
                name="name"
                placeHolder="TeaName"
                value="name"
                type="text"
                textContent="Team Name"
                
                />
                                <InputFrom 
                
                name="category"
                placeHolder="category"
                value="category"
                type="text"
                textContent="category"
                
                />
                <BioCard placeHolder="Team bio" />
                
                <InputImage
                
                name="imageUrl"
                placeHolder="image"
                value="ss"
                type="file"
                textContent="image url"
                
                />
                <SpecializationMultiSelect/>
            </form>

        </div>
    )

}