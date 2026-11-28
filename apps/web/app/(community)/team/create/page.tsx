"use client";

import { useRouter } from "next/navigation";

import TeamForm from "../_components/TeamForm";
import { teamApi } from "../_lib/team-api";
import { EMPTY_TEAM_FORM } from "../_lib/team-form";

export default function CreateTeamPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-8">
      <TeamForm
        title="Create a team"
        description="Fields marked with * are required."
        submitLabel="Create Team"
        slugHint="Used in the team URL. Filled in from the name, but you can edit it."
        initialValues={EMPTY_TEAM_FORM}
        onSubmit={async (payload) => {
          await teamApi.create(payload);
          router.push("/team");
        }}
        onCancel={() => router.back()}
      />
    </div>
  );
}
