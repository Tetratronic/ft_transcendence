import { Search } from "lucide-react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { roleLabels } from "@/lib/admin-permissions";
import { MemberSelect } from "./member-select";

export type MemberFilterValues = { search: string; role: string; status: string };

const roles = { "": "All roles", ...roleLabels };
const statuses = { "": "All statuses", active: "Active", banned: "Banned" };

export function MemberFilters({
  filters,
  query,
  onQueryChange,
  onChange,
  showEmail = true,
}: {
  filters: MemberFilterValues;
  query: string;
  onQueryChange: (value: string) => void;
  onChange: (patch: Partial<MemberFilterValues>) => void;
  showEmail?: boolean;
}) {
  return (
    <FieldGroup className="gap-3 md:flex-row">
      <Field className="min-w-0 flex-1">
        <FieldLabel htmlFor="member-search" className="sr-only">
          Search members
        </FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="member-search"
            type="search"
            maxLength={100}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={
              showEmail
                ? "Search name, username or email…"
                : "Search name or username…"
            }
          />
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
      </Field>
      <div className="flex flex-wrap gap-3">
        <Field className="w-auto">
          <FieldLabel htmlFor="role-filter" className="sr-only">
            Filter by role
          </FieldLabel>
          <MemberSelect
            id="role-filter"
            label="Filter by role"
            value={filters.role}
            options={roles}
            onChange={(role) => onChange({ role })}
          />
        </Field>
        <Field className="w-auto">
          <FieldLabel htmlFor="status-filter" className="sr-only">
            Filter by account status
          </FieldLabel>
          <MemberSelect
            id="status-filter"
            label="Filter by account status"
            value={filters.status}
            options={statuses}
            onChange={(status) => onChange({ status })}
          />
        </Field>
      </div>
    </FieldGroup>
  );
}
