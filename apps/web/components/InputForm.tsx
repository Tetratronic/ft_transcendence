
import { Search, X } from "lucide-react"
import { useState } from "react"

type InputProps = {
  id?: string
  name?: string
  value?: string
  placeHolder: string
  textContent?: string
  type?: string
  forH?: string
  onChange?: (value: string) => void
  check: boolean
}

export default function InputFrom({
  id,
  name,
  value = "",
  placeHolder,
  textContent,
  type = "text",
  forH,
  check,
  onChange,
}: InputProps) {
  const [val, setValue] = useState(value)

  function handleEvent(str: string) {
    setValue(str)
    onChange?.(str)
  }

  return (
    <div className="relative max-w-110 pt-2">
      {textContent && (
        <label
          className="mb-2 block text-xs font-mono text-fg-secondary"
          htmlFor={forH || id}
        >
          {textContent}
        </label>
      )}

      <div className="relative w-full">
        {/* Search icon */}
        <Search
          className="
            pointer-events-none
            absolute
            left-3
            top-1/2
            h-4
            w-4
            -translate-y-1/2
            text-fg-secondary
          "
        />

        <input
          required={check}
          type={type}
          placeholder={placeHolder}
          value={val}
          id={id}
          name={name}
          onChange={(e) => handleEvent(e.target.value)}
          className="
            h-10
            w-full
            rounded-lg
            border
            border-border-strong
            bg-surface
            pl-10
            pr-10
            text-sm
            text-fg
            placeholder:text-fg-muted
            transition-colors

            focus:border-accent
            focus:outline-none
            focus:ring-1
            focus:ring-accent/30
          "
        />


        {val && (
          <button
            type="button"
            onClick={() => handleEvent("")}
            aria-label="Clear search"
            className="
              absolute
              right-3
              top-1/2
              -translate-y-1/2
              rounded-md
              p-1
              text-fg-secondary
              transition-colors
              hover:bg-surface-hover
              hover:text-fg
            "
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}

