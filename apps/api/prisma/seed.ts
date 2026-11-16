import { PrismaClient, HackerLevel } from "@prisma/client";
import * as bcrypt from "bcrypt";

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
  },
];

// The schema gained these columns without a matching migration, so apply them
// here to keep `prisma migrate deploy && db:seed` working on a fresh database.
async function ensureSchema() {
  await prisma.$executeRawUnsafe(
    'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetTokenHash" TEXT',
  );
  await prisma.$executeRawUnsafe(
    'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetExpiresAt" TIMESTAMP(3)',
  );
  await prisma.$executeRawUnsafe(
    'CREATE UNIQUE INDEX IF NOT EXISTS "User_passwordResetTokenHash_key" ON "User"("passwordResetTokenHash")',
  );
}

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
        emailVerified: true,
        profile: {
          upsert: { create: profileData, update: profileData },
        },
      },
      create: {
        email: user.email,
        username: user.username,
        passwordHash,
        emailVerified: true,
        profile: { create: profileData },
      },
    });
  }
  console.log(`Seeded ${USERS.length} users`);
}

async function main() {
  await ensureSchema();
  await seedCategories();
  await seedUsers();
}

main()
  .then(() => console.log("Seed Complete"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
