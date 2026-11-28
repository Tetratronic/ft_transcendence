"use client";

import type { RoleMatrix as Matrix } from "@/lib/admin-api";
import {
  permissionLabels,
  roleLabels,
  type Permission,
} from "@/lib/admin-permissions";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminPageHeader } from "./admin-headers";

const permissionList = Object.keys(permissionLabels) as Permission[];

export function RoleMatrix({ matrix }: { matrix: Matrix }) {
  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        title="Roles and permissions"
        description="Roles are fixed and hierarchical. Every admin action is checked against this matrix by the API, not only by the interface."
      />

      <div className="border-y border-border">
        <Table className="min-w-[34rem]">
          <TableCaption className="sr-only">
            Permissions granted to each global role
          </TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col">Permission</TableHead>
              {matrix.roles.map((role) => (
                <TableHead key={role} scope="col" className="text-center">
                  {roleLabels[role]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissionList.map((permission) => (
              <TableRow key={permission} className="hover:bg-transparent">
                <TableCell className="font-medium">
                  {permissionLabels[permission]}
                </TableCell>
                {matrix.roles.map((role) => {
                  const allowed =
                    matrix.permissions[role]?.includes(permission) ?? false;
                  return (
                    <TableCell key={role} className="text-center">
                      <span
                        aria-hidden="true"
                        className={
                          allowed
                            ? "text-base font-semibold text-foreground"
                            : "text-base text-muted-foreground/50"
                        }
                      >
                        {allowed ? "✓" : "—"}
                      </span>
                      <span className="sr-only">
                        {allowed ? "Allowed" : "Not allowed"}
                      </span>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
