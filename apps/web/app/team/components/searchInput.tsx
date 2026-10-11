

import { Search } from 'lucide-react';




export function SearchInput({ value, onChange, placeholder = "search…" }: {value: string, onChange: (val:string)=>void, placeholder: string}) {
  return (
    <div className="relative flex-1 min-w-[220px]">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
      <input
        name={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] pl-9 pr-3.5 py-2.5 rounded-md text-[13.5px] focus:outline-none focus:border-[var(--border-strong)]"
      />
    </div>
  );
}