'use client'

// Your create page, now just a few lines. Move _components and _lib to a
// shared folder (e.g. app/team/_components) so both pages import them.
import { useRouter } from 'next/navigation'

import TeamForm from '../_components/TeamForm'
import { teamApi } from '../_lib/teamApi'
import { EMPTY_VALUES } from '../_lib/teamForm'

export default function CreateTeamPage() {
  const router = useRouter()

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-8">
      <TeamForm
        title="Create a team"
        description="Fields marked with * are required."
        submitLabel="Create Team"
        initialValues={EMPTY_VALUES}
        onSubmit={async (payload) => {
          await teamApi.create(payload)
          router.push('/team')
        }}
        onCancel={() => router.back()}
      />
    </div>
  )
}
