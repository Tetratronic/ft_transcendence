import { GlobalRole, PrismaClient, HackerLevel } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "CTF", slug: "ctf", description: "Competitions, team recruitment, and challenge discussions" },
  { name: "News", slug: "news", description: "Cybersecurity news, vulnerabilities, and advisories" },
  { name: "Learning", slug: "learning", description: "Courses, books, videos, repos, and tools" },
  { name: "General", slug: "general", description: "Everything that doesn't fit elsewhere" },
];

const USERS = [
  {
    email: "ali@example.com",
    username: "ali",
    name: "Ali",
    lastName: "Hassan",
    password: "Ali12345",
    imageUrl: "51667c46-db8f-4b08-a149-5e2255e403ca.webp",
    level: HackerLevel.BEGINNER,
    role: GlobalRole.USER,
  },
  {
    email: "sara@example.com",
    username: "sara",
    name: "Sara",
    lastName: "Ahmed",
    password: "Sara12345",
    imageUrl: "1972fc66-8021-4025-820e-f032d94fa637.webp",
    level: HackerLevel.INTERMEDIATE,
    role: GlobalRole.USER,
  },
  {
    email: "omar@example.com",
    username: "omar",
    name: "Omar",
    lastName: "Said",
    password: "Omar12345",
    imageUrl: "91aaeb8f-a3ef-42d6-8b40-907dcdb69f2e.webp",
    level: HackerLevel.ADVANCED,
    role: GlobalRole.USER,
  },
  {
    email: "zakaria@example.com",
    username: "zakaria",
    name: "Zakaria",
    lastName: "Zakaria",
    password: "Zakaria12345",
    imageUrl: "0b87a9ca-b6c3-4470-bdb8-cdba8d610d68.webp",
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
