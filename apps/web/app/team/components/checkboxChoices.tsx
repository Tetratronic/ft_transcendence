'use client'
// import Select from 'react-dropdown-select'
import { useState } from "react";
import InputFrom from "@/components/InputForm";
import { it } from "node:test";

const GROUPS = [
  {
    category: "Offensive Security",
    items: ["Penetration Testing", "Red Teaming", "Bug Bounty / Vulnerability Research"],
  },
  {
    category: "Defensive Security",
    items: [
      "Security Operations (SOC Analyst)",
      "Incident Response",
      "Threat Intelligence",
      "Blue Team Engineering",
    ],
  },
  {
    category: "Application & Product Security",
    items: ["Application Security (AppSec)", "Cloud Security", "DevSecOps"],
  },
  {
    category: "Identity & Infrastructure",
    items: ["Identity and Access Management (IAM)", "Network Security", "Endpoint Security"],
  },
  {
    category: "Governance & Human-Facing",
    items: [
      "GRC (Governance, Risk, and Compliance)",
      "Security Awareness / Social Engineering Defense",
      "Digital Forensics",
    ],
  },
  {
    category: "Specialized / Niche",
    items: [
      "Cryptography",
      "IoT / Embedded Security",
      "ICS/OT Security",
      "Malware Analysis / Reverse Engineering",
    ],
  },
];

export default function SpecializationMultiSelect(){

  const [selected, SetSelected] = useState([]);
  
   
   const setOption = (value: any)=>{
    if (selected.includes(value)){
      const removed = selected.filter(item=> item !== value)
      SetSelected([...removed])
    }
    else{
      SetSelected([value, ...selected]);
    }
   }
  

  return (
    <div className="  w-full flex justify-center items-start" >
      <div  className=" relative w-99 " >
      <label htmlFor="" className=" mt-6 block font-body text-fg "> 
        Specializations
      </label>
        <div className="gap-1 my-3  flex flex-wrap">
        {
          selected.map((item)=>(
            <span className="border border-border bg-surface p-1 m-1 rounded-full " onClick={()=>setOption(item)}>{item}</span>
          ))
        }
        </div>
        
        <div className="flex flex-col overflow-y-auto items-start max-h-75">

          

                    
                  <select className="  w-full  border border-border hover:border-accent-hover p-2 rounded-md  ">
                    
                {

                  GROUPS.map((items)=>(
  
                    <optgroup key={items.category} label={items.category} >
                        {
                          
                          items.items.map((item)=>(
        
                            <option value={item} key={items.category} onClick={()=>{setOption(item)}} className=" h-full m-1">
        
                              {/* <input  type="checkbox" className="inline m-1" /> */}
                                {item}
                      
                            </option>
                          ))
                        }
                        
                    </optgroup>
                   
                  ))
                  
                  }
                </select>

        </div>
      
      </div>

    </div>
  );

}
