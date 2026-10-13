'use client'
// import Select from 'react-dropdown-select'
import { useEffect, useState } from "react";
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

// Map full names -> short abbreviations for badge display
const ABBREVIATIONS: Record<string, string> = {
  "Penetration Testing": "PenTest",
  "Red Teaming": "Red Team",
  "Bug Bounty / Vulnerability Research": "Bug Bounty",
  "Security Operations (SOC Analyst)": "SOC",
  "Incident Response": "IR",
  "Threat Intelligence": "CTI",
  "Blue Team Engineering": "Blue Team",
  "Application Security (AppSec)": "AppSec",
  "Cloud Security": "CloudSec",
  DevSecOps: "DevSecOps",
  "Identity and Access Management (IAM)": "IAM",
  "Network Security": "NetSec",
  "Endpoint Security": "EDR",
  "GRC (Governance, Risk, and Compliance)": "GRC",
  "Security Awareness / Social Engineering Defense": "SocEng",
  "Digital Forensics": "DFIR",
  Cryptography: "Crypto",
  "IoT / Embedded Security": "IoT Sec",
  "ICS/OT Security": "ICS/OT",
  "Malware Analysis / Reverse Engineering": "RevEng",
};

const getAbbr = (name: string) => ABBREVIATIONS[name] ?? name;
type TYPE= {
 
  setArray: (array : string, value: any)=> void;
}
export default function SpecializationMultiSelect(arg: TYPE) {
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const toggleOption = (value: string) => {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [value, ...prev]
    );
   
   
  };
  useEffect(()=>{
    arg.setArray("category", selected)
  }, [selected])

  return (
    <div className="w-full flex  text-[15px] items-start">
      <div className="relative w-99">
        <label className="mt-6 block font-body text-fg-secondary ">Specializations</label>

        {/* Selected badges */}
        <div className="gap-1 my-3 flex flex-wrap">
          {selected.map((item) => (
            <span
              key={item}
              onClick={() => toggleOption(item)}
              className="border border-border bg-surface p-1 m-1 rounded-full cursor-pointer"
              title={item} // full name on hover
            >
              {getAbbr(item)} ✕ 
            </span>
          ))}
        </div>

        {/* Dropdown trigger */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o) }
          className="w-full text-left border  border-border hover:border-accent-hover p-2 rounded-md"
        >
          Select specializations...
        </button>

        {/* Custom dropdown list */}
        {open && (
          <div className="flex flex-col overflow-y-auto items-start max-h-75 border border-border rounded-md mt-1">
            {GROUPS.map((group) => (
              <div key={group.category} className="w-full">
                <div className="px-2 py-1 font-semibold text-sm bg-surface">
                  {group.category}
                </div>
                {group.items.map((item) => (
                  <label
                    key={item}
                   
                    className="flex items-center  gap-2 w-full px-3 py-1 hover:bg-surface cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(item) }
                      onChange={() => toggleOption(item)}
                      className="m-1"
                    />
                    {item}
                  </label>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
