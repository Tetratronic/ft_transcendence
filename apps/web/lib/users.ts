// lib/users.ts
// Temporary data layer with fake users.
// Replace the two functions below with real database queries (Prisma, Supabase, SQL...).

import { API_URL } from "./api";

export type User = {
  name: string;       // unique handle, used in the URL: /u/zel-yama
  displayName: string;    // public name
  imageUrl: string;         // image path
  bio: string;
  country: string;
  team: string;
  email: string;
  showEmail: boolean;     // comes from the "Expose email address" toggle
  visibility: "public" | "friends"; // comes from "Profile visibility"
  joinedAt: string;       // ISO date
  points: number;
  rank: number;
  skills: string;
  id:string;
};


// Find one user by exact username (used by the profile page).
export async function getUserByUsername(username: string): Promise<User | null> {
  try{
    username = encodeURIComponent(username)
    const response =  await fetch(`${API_URL}/profile/user?user=${username}`)
    if (!response.ok){
      console.log("error in get users by name ");
      throw new Error("error in getting user by name ")
    }
    return  await response.json() as User;
  }catch(error){
    console.log(error);
  }
  return null;
  // return USERS.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
}
// Search users by display name OR username (used by the search page).
// Case-insensitive, matches any part of the name.
export async function searchUsers(query: string): Promise<User[]> {
 try{
    query = encodeURIComponent(query)
    const response =  await fetch(`${API_URL}/profile/search?name=${query}`)
    if (!response.ok){
      console.log("error in get users by name ");
      throw new Error("error in getting user by name ")
    }
    return  await response.json() as User[];


  }catch(error){
    console.log(error);
  }
  const users: User[] = []
  return users;
  // return USERS
}

export async function  findAll(): Promise<User[]> {
 try{
  
    const response =  await fetch(`${API_URL}/profile/all`)
    if (!response.ok){
      console.log("error in get users by name ");
      throw new Error("error in getting user by name ")
    }
    return  await response.json() as User[];


  }catch(error){
    console.log(error);
  }
  const users: User[] = []
  return users;
  // return USERS
}