'use client'

import { useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import countries from 'i18n-iso-countries'
import en from 'i18n-iso-countries/langs/en.json'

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

countries.registerLocale(en)

export const COUNTRIES = Object.entries(countries.getNames('en'))
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name))

// "MA" -> flag emoji
function codeToEmoji(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
}

type Props = {
  /** Selected country code, e.g. "MA". Optional: works on its own without it. */
  country?: string
  /** Old API, still supported: func("country", code) */
  func?: (field: string, value: string) => void
  onChange?: (code: string) => void
  label?: string
  id?: string
}

export default function CountrySelect({
  country,
  func,
  onChange,
  label = 'Country',
  id = 'country',
}: Props) {
  const [internal, setInternal] = useState('')
  const [open, setOpen] = useState(false)

  // Controlled when the parent passes `country`, otherwise uses its own state
  const selected = country ?? internal
  const selectedCountry = COUNTRIES.find((c) => c.code === selected)

  const handleSelect = (code: string) => {
    if (country === undefined) setInternal(code)
    func?.('country', code)
    onChange?.(code)
    setOpen(false)
  }

  return (
    <div className="w-full space-y-2">
      <Label htmlFor={id}>{label}</Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            {selectedCountry ? (
              <span className="flex items-center gap-2">
                <span>{codeToEmoji(selectedCountry.code)}</span>
                <span>{selectedCountry.name}</span>
              </span>
            ) : (
              <span className="text-muted-foreground">Select a country...</span>
            )}
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search country..." />
            <CommandList className="max-h-60">
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup>
                {COUNTRIES.map((c) => (
                  <CommandItem
                    key={c.code}
                    value={c.name}
                    keywords={[c.code]} // typing "MA" also finds Morocco
                    onSelect={() => handleSelect(c.code)}
                  >
                    <span>{codeToEmoji(c.code)}</span>
                    <span className="flex-1">{c.name}</span>
                    <Check className={cn('size-4', selected === c.code ? 'opacity-100' : 'opacity-0')} />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}