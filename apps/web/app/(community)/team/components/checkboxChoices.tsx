'use client'

import { useState } from 'react'
import { Check, ChevronsUpDown, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const GROUPS = [
  {
    category: 'Offensive Security',
    items: ['Penetration Testing', 'Red Teaming', 'Bug Bounty / Vulnerability Research'],
  },
  {
    category: 'Defensive Security',
    items: [
      'Security Operations (SOC Analyst)',
      'Incident Response',
      'Threat Intelligence',
      'Blue Team Engineering',
    ],
  },
  {
    category: 'Application & Product Security',
    items: ['Application Security (AppSec)', 'Cloud Security', 'DevSecOps'],
  },
  {
    category: 'Identity & Infrastructure',
    items: ['Identity and Access Management (IAM)', 'Network Security', 'Endpoint Security'],
  },
  {
    category: 'Governance & Human-Facing',
    items: [
      'GRC (Governance, Risk, and Compliance)',
      'Security Awareness / Social Engineering Defense',
      'Digital Forensics',
    ],
  },
  {
    category: 'Specialized / Niche',
    items: [
      'Cryptography',
      'IoT / Embedded Security',
      'ICS/OT Security',
      'Malware Analysis / Reverse Engineering',
    ],
  },
]

// Full name -> short abbreviation for the badges
const ABBREVIATIONS: Record<string, string> = {
  'Penetration Testing': 'PenTest',
  'Red Teaming': 'Red Team',
  'Bug Bounty / Vulnerability Research': 'Bug Bounty',
  'Security Operations (SOC Analyst)': 'SOC',
  'Incident Response': 'IR',
  'Threat Intelligence': 'CTI',
  'Blue Team Engineering': 'Blue Team',
  'Application Security (AppSec)': 'AppSec',
  'Cloud Security': 'CloudSec',
  DevSecOps: 'DevSecOps',
  'Identity and Access Management (IAM)': 'IAM',
  'Network Security': 'NetSec',
  'Endpoint Security': 'EDR',
  'GRC (Governance, Risk, and Compliance)': 'GRC',
  'Security Awareness / Social Engineering Defense': 'SocEng',
  'Digital Forensics': 'DFIR',
  Cryptography: 'Crypto',
  'IoT / Embedded Security': 'IoT Sec',
  'ICS/OT Security': 'ICS/OT',
  'Malware Analysis / Reverse Engineering': 'RevEng',
}

const getAbbr = (name: string) => ABBREVIATIONS[name] ?? name

type Props = {
  /** Controlled mode: pass the selected list and onChange. Optional. */
  value?: string[]
  onChange?: (next: string[]) => void
  /** Old API, still supported: setArray("category", nextArray) */
  setArray?: (field: string, value: string[]) => void
  field?: string
  label?: string
  id?: string
}

export default function SpecializationMultiSelect({
  value,
  onChange,
  setArray,
  field = 'category',
  label = 'Specializations',
  id = 'specializations',
}: Props) {
  const [internal, setInternal] = useState<string[]>([])
  const [open, setOpen] = useState(false)

  // Works controlled (value prop) or on its own (internal state)
  const selected = value ?? internal

  const update = (next: string[]) => {
    if (value === undefined) setInternal(next)
    onChange?.(next)
    setArray?.(field, next) // gets the NEW array, not the stale one
  }

  const toggle = (item: string) =>
    update(selected.includes(item) ? selected.filter((i) => i !== item) : [...selected, item])

  return (
    <div className="w-full space-y-3">
      <Label htmlFor={id}>{label}</Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger >
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            <span className={cn(selected.length === 0 && 'text-muted-foreground')}>
              {selected.length === 0 ? 'Select specializations...' : `${selected.length} selected`}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search specializations..." />
            <CommandList className="max-h-72">
              <CommandEmpty>No specialization found.</CommandEmpty>
              {GROUPS.map((group) => (
                <CommandGroup key={group.category} heading={group.category}>
                  {group.items.map((item) => {
                    const checked = selected.includes(item)
                    return (
                      <CommandItem
                        key={item}
                        value={item}
                        keywords={[getAbbr(item)]}
                        onSelect={() => toggle(item)} // popover stays open for multi-select
                      >
                        <span
                          className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded-sm border',
                            checked ? 'border-primary bg-primary text-primary-foreground' : 'opacity-60',
                          )}
                        >
                          {checked && <Check className="size-3" />}
                        </span>
                        {item}
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected badges, click the x to remove */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <Badge key={item} variant="secondary" className="gap-1 pr-1" title={item}>
              {getAbbr(item)}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                className="rounded-sm p-0.5 hover:bg-foreground/10"
                onClick={() => toggle(item)}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}