import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Shared composition for role editing and the member filters.
export function MemberSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  id,
}: {
  label: string;
  value: Value;
  options: Record<Value, string>;
  onChange: (value: Value) => void;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <Select
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger id={id} aria-label={label} className="min-w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="dark app-theme">
        <SelectGroup>
          {(Object.keys(options) as Value[]).map((key) => (
            <SelectItem key={key} value={key}>
              {options[key]}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
