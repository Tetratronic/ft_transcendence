// These are only descriptions of your data (copied from your Prisma schema).
// They do not change how the code runs, they just help the editor warn you about typos.

// "?" means the field can be empty (null / missing)

export type Role = "USER" | "OWNER" | "ADMIN"

export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELED"

// Who is looking at the page, in simple words
export type ViewerRole = "admin" | "member" | "visitor"

// model Teams
export type Team = {
  id: string
  name: string
  slug: string
  bio: string
  category: string[]
  tagline?: string
  requirement?: string
  ranking?: string
  country?: string
  website?: string
  github?: string
  discord?: string
  ctftimeUrl?: string
  imageUrl?: string
  created: string
  status: boolean // true = open, false = closed
  Owner_id: string
}

// model TeamMember
export type TeamMember = {
  id: string
  name: string,
  lastname: string,
  imageUrl: string,
  role: Role
  User_id: string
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
}
