import { GlobalRole, PrismaClient, HackerLevel } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { getSeedOptions } from "../src/prisma/seed-options";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "CTF", slug: "ctf", description: "Competitions, team recruitment, and challenge discussions" },
  { name: "News", slug: "news", description: "Cybersecurity news, vulnerabilities, and advisories" },
  { name: "Learning", slug: "learning", description: "Courses, books, videos, repos, and tools" },
  { name: "General", slug: "general", description: "Everything that doesn't fit elsewhere" },
  { name: "Team", slug: "team", description: "Posts published by a CTF team" },
];

const USERS = [
  {
    email: "ali@example.com",
    username: "ali",
    name: "Ali",
    lastName: "Hassan",
    country: "morocco",
    password: "Ali12345",
    imageUrl: "hackerBlue.webp",
    level: HackerLevel.BEGINNER,
    role: GlobalRole.USER,
  },
  {
    email: "sara@example.com",
    username: "sara",
    name: "Sara",
    country: "morocco",
    lastName: "Ahmed",
    password: "Sara12345",
    imageUrl: "a-hacker-woman-in-a-black-hoodie-hacking-at-a-computer-photo.webp",
    level: HackerLevel.INTERMEDIATE,
    role: GlobalRole.USER,
  },
  {
    email: "omar@example.com",
    username: "omar",
    name: "Omar",
    lastName: "Said",
    
    country: "morocco",
    password: "Omar12345",
    imageUrl: "hackerShine.webp",
    level: HackerLevel.ADVANCED,
    role: GlobalRole.USER,
  },
  {
    email: "zakaria@example.com",
    username: "zakaria",
    name: "Zakaria",
    lastName: "Zakaria",
    password: "Zakaria12345",
     country: "morocco",
    imageUrl: "hackerBend.webp",
    level: HackerLevel.EXPERT,
    role: GlobalRole.USER,
  },
  {
    email: "abenkaro@example.com",
    username: "abenkaro",
    name: "Abenkaro",
    lastName: "Admin",
    password: "Abenkaro12345",
    level: HackerLevel.EXPERT,
    role: GlobalRole.SUPERADMIN,
  },
  {
    email: "hfalati@example.com",
    username: "hfalati",
    name: "Hfalati",
    lastName: "Admin",
    password: "Hfalati12345",
    level: HackerLevel.EXPERT,
    role: GlobalRole.SUPERADMIN,
  },
  {
    email: "mhoussas@example.com",
    username: "mhoussas",
    name: "Mhoussas",
    lastName: "Admin",
    password: "Mhoussas12345",
    level: HackerLevel.EXPERT,
    role: GlobalRole.SUPERADMIN,
  },
  {
    email: "zelyama@example.com",
    username: "zelyama",
    name: "Zelyama",
    lastName: "Admin",
    password: "Zelyama12345",
    level: HackerLevel.EXPERT,
    role: GlobalRole.SUPERADMIN,
  },
  {
    email: "moderator@example.com",
    username: "moderator",
    name: "Mina",
    lastName: "Moderator",
    password: "Moderator12345",
    level: HackerLevel.ADVANCED,
    role: GlobalRole.MODERATOR,
  },
  {
    email: "admin@example.com",
    username: "admin",
    name: "Admin",
    lastName: "User",
    password: "Admin12345",
    level: HackerLevel.ADVANCED,
    role: GlobalRole.ADMIN,
  },
  {
    email: "community@example.com",
    username: "community",
    name: "Community",
    lastName: "Member",
    password: "Community12345",
    level: HackerLevel.INTERMEDIATE,
    role: GlobalRole.USER,
  },
];

async function seedCategories() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }
  console.log(`Seeded ${CATEGORIES.length} categories`);
}

async function seedUsers() {
  for (const user of USERS) {
    const passwordHash = await bcrypt.hash(user.password, 12);

    const profileData = {
      name: user.name,
      lastName: user.lastName,
      email: user.email,
      country: user.country,
      bio: `Hi, I'm ${user.name}`,
      imageUrl: user.imageUrl,
      skills: ["pwn", "JavaScript", "TypeScript"],
      interests: ["CTF", "web security", "reverse engineering"],
      tools: ["Burp Suite", "Ghidra"],
      level: user.level,
    };

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        username: user.username,
        passwordHash,
        role: user.role,
        emailVerified: true,
        profile: {
          upsert: { create: profileData, update: profileData },
        },
      },
      create: {
        email: user.email,
        username: user.username,
        passwordHash,
        role: user.role,
        emailVerified: true,
        profile: { create: profileData },
      },
    });
  }
  console.log(`Seeded ${USERS.length} users`);
}

async function main() {
  const options = getSeedOptions(process.env);
  await seedCategories();
  if (options.demoUsers) await seedUsers();
}

main()
  .then(() => console.log("Seed Complete"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
