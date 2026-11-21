"use client";

import Link from "next/link";
import { Check, Minus, ShieldCheck } from "lucide-react";
import type { RoleMatrix as Matrix } from "@/lib/admin-api";
import {
  permissionLabels,
  roleLabels,
  type Permission,
} from "@/lib/admin-permissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const permissionList = Object.keys(permissionLabels) as Permission[];

export function RoleMatrix({ matrix }: { matrix: Matrix }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <Badge variant="secondary">Roles</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Roles and permissions
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Roles are fixed and hierarchical. Every admin action is checked against
          this matrix by the API, not only by the interface.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" />
            Permission matrix
          </CardTitle>
          <CardDescription>
            What each role can do across the administration workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableCaption className="sr-only">
              Permissions granted to each global role
            </TableCaption>
            <TableHeader>
              <TableRow>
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
                <TableRow key={permission}>
                  <TableCell className="min-w-52 font-medium">
                    {permissionLabels[permission]}
                  </TableCell>
                  {matrix.roles.map((role) => {
                    const allowed =
                      matrix.permissions[role]?.includes(permission) ?? false;
                    return (
                      <TableCell key={role} className="text-center">
                        {allowed ? (
                          <Check
                            className="mx-auto size-4 text-primary"
                            aria-label="Allowed"
                          />
                        ) : (
                          <Minus
                            className="mx-auto size-4 text-muted-foreground"
                            aria-label="Not allowed"
                          />
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle>You can assign</CardTitle>
            <CardDescription>
              Roles you may grant from a member’s page.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {matrix.assignable.length ? (
              matrix.assignable.map((role) => (
                <Badge key={role} variant="outline">
                  {roleLabels[role]}
                </Badge>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Your role cannot assign roles.
              </p>
            )}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>Browse by role</CardTitle>
            <CardDescription>Open the member directory filtered by role.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {matrix.roles.map((role) => (
              <Button
                key={role}
                variant="outline"
                size="sm"
                render={<Link href={`/admin/users?role=${role}`} />}
                nativeButton={false}
              >
                {roleLabels[role]}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
