import { useState, useMemo } from "react";
import { Search, ChevronDown, Check } from "lucide-react";
import countries from "i18n-iso-countries";
import en from "i18n-iso-countries/langs/en.json";

countries.registerLocale(en);

export const COUNTRIES = Object.entries(countries.getNames("en"))
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

function codeToEmoji(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}
type T = {

 country?: string;
  
  func: (str: string, value: any)=>void
}
export default function CountrySelect(arg: T) {
  const [selected, setSelected] = useState<string | null>(null); // stores country code
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () =>
      COUNTRIES.filter((c) =>
        c.name.toLowerCase().includes(query.toLowerCase())
      ),
    [query]
  );

  const selectedCountry = COUNTRIES.find((c) => c.code === selected);
  // if (arg.country)
  //     setSelected(arg.country)
  const handleSelect = (code: string) => {
    setSelected(code);
    
    setOpen(false);
    setQuery("");
    arg.func("country", code);
  };
  if (filtered.length === 0)
      setQuery("")

  return (
    <div className="relative w-full max-w-99">
      <label className="mt-6 block font-body text-fg">Country</label>

      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between border border-border hover:border-accent-hover p-2 rounded-md mt-2"
      >
        <span className="flex items-center gap-2">
          {selectedCountry ? (
            <>
              <span>{codeToEmoji(selectedCountry.code)}</span>
              <span>{selectedCountry.name}</span>
            </>
          ) : (
            <span className="text-fg-muted">Select a country...</span>
          )}
        </span>
        <ChevronDown className="w-4 h-4 text-fg-muted" />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-10 w-full mt-1 border border-border rounded-md bg-surface shadow-md">
          {/* Search box */}
          <div className="flex items-center gap-2 px-2 py-1 border-b border-border">
            <Search className="w-4 h-4 text-fg-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country..."
              className="w-full bg-transparent outline-none py-1"
            />
          </div>

          {/* List */}
          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-fg-muted text-sm">No results </div>
             
        
            )}
            {filtered.map((c) => (
              <div
                key={c.code}
                onClick={() => handleSelect(c.code)}
                className="flex items-center justify-between px-3 py-1.5 hover:bg-border/30 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span>{codeToEmoji(c.code)}</span>
                  <span>{c.name}</span>
                </span>
                {selected === c.code && <Check className="w-4 h-4 text-accent" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
