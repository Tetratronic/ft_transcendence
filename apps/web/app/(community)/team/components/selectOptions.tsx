'use client'

import { useState } from 'react'

import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Props = {
  /** true = opened, false = closed. Optional: works on its own without it. */
  status?: boolean
  /** Old API, still supported: func("status", boolean) */
  func?: (field: string, value: boolean) => void
  onChange?: (isOpen: boolean) => void
  label?: string
  id?: string
}

export default function SelectOption({ status, func, onChange, label = 'Status', id = 'status' }: Props) {
  const [internal, setInternal] = useState(false)

  // Controlled when the parent passes `status`, otherwise uses its own state
  const isOpen = status ?? internal

  const handleChange = (next: string | null) => {
    const open = next === 'opened'
    if (status === undefined) setInternal(open)
    func?.('status', open)
    onChange?.(open)
  }

  return (
    <div className="w-full space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={isOpen ? 'opened' : 'closed'}  onValueChange={handleChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="closed">Closed</SelectItem>
          <SelectItem value="opened">Opened</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}