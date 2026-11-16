export type Role = 'OWNER' | 'ADMIN' | 'USER'

export type Me = { id: string; userName: string; email: string }

export type Team = {
  id: string
  name: string
  slug: string
  tagline?: string | null
  bio: string
  requirement?: string | null
  ranking?: string | null
  country?: string | null
  category: string[]
  website?: string | null
  github?: string | null
  discord?: string | null
  ctftimeUrl?: string | null
  imageUrl?: string | null
  status: boolean
}
export type TeamStatus = 'OWNER' | 'ADMIN' | 'USER'


export type TeamMember = {
  id: string
  name: string
  lastname: string
  imageUrl: string
  role: Role
  User_id: string
  
}

// A user returned by the search endpoint.
export type SearchUser = {
  id: string
  imageUrl: string | null
  name: string | null
  lastName: string | null
}

// An invitation the logged-in user received.
export type Invitation = {
  id: string
  team: { id: string; name: string; imageUrl?: string | null }
  invitedBy?: { userName: string } | null
}
