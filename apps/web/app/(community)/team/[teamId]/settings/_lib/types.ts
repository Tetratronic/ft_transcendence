import { string } from "zod";

export type Role = 'OWNER' | 'ADMIN' | 'USER'

export type GlobalRole = 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPERADMIN'

export type Me = { id: string; userName: string; email: string; role: GlobalRole }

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
  website?: string 
  github?: string 
  discord?: string
  ctftimeUrl?: string 
  imageUrl?: string 
  status: boolean
  Owner_id: string
  created: string
}
// export type Team = {
//   id: string
//   name: string
//   slug: string
//   bio: string
//   category: string[]
//   tagline?: string
//   requirement?: string
//   ranking?: string
//   country?: string
//   website?: string
//   github?: string
//   discord?: string
//   ctftimeUrl?: string
//   imageUrl?: string
//   created: string
//   status: boolean // true = open, false = closed
//   Owner_id: string
// }

export type TeamStatus = 'OWNER' | 'ADMIN' | 'USER'


export type TeamMember = {
  id: string
  profileId?: string | null
  username?: string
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
  id_user: string 
 }

// An invitation the logged-in user received.

// These are only descriptions of your data (copied from your Prisma schema).
// They do not change how the code runs, they just help the editor warn you about typos.

// "?" means the field can be empty (null / missing)



export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELED"

// Who is looking at the page, in simple words
export type ViewerRole = "admin" | "member" | "visitor"


// model TeamMember

export type teamInvitations = {
  id: string
  status: RequestStatus
  createdAt: string
  senderId: string
  sender?: { userName: string } // only if your backend includes the sender
}

// model TeamJoin
export type JoinRequest = {
  id: string
  status: RequestStatus
  createdAt: string
  senderId: string
  sender?: { userName: string } // only if your backend includes the sender
}

// answer of /auth/me
export type CurrentUser = {
  id: string
  userName: string
  email: string
  role: GlobalRole
}






// An invitation the logged-in user received.
export type Invitation = {
  id: string
  team: { id: string; name: string; imageUrl?: string | null }
  invitedBy?: { userName: string } | null
}
