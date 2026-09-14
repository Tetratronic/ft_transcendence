'use client'
import Select from 'react-dropdown-select'
import { useState , useEffect, useRef } from "react";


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




  return (
    <div className="  w-full flex justify-center items-start" >
      <div  className=" relative w-99 " >
      <label htmlFor="" className=" block font-body text-fg "> 
        Specializations
      </label>
      <Select
        className='bg-bg  '
        name="Specializations"
        options={GROUPS}
        labelField='category'
        valueField='items'
         backspaceDelete
      color='black'
      
        multi
      >
      </Select>
      </div>

    </div>
  );

}
