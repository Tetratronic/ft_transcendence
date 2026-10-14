import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "CTF", slug: "ctf", description: "Competitions, team recruitment, and challenge discussions" },
  { name: "News", slug: "news", description: "Cybersecurity news, vulnerabilities, and advisories" },
  { name: "Learning", slug: "learning", description: "Courses, books, videos, repos, and tools" },
  { name: "General", slug: "general", description: "Everything that doesn't fit elsewhere" },
];

const USERS = [
  { email: "ali@example.com", username: "ali", name: "Ali", lastName: "Hassan", password: "Ali12345" },
  { email: "sara@example.com", username: "sara", name: "Sara", lastName: "Ahmed", password: "Sara12345" },
  { email: "omar@example.com", username: "omar", name: "Omar", lastName: "Said", password: "Omar12345" },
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
      bio: `Hi, I'm ${user.name}`,
      skills: "JavaScript, TypeScript",
    };

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        profile: {
          upsert: { create: profileData, update: profileData },
        },
      },
      create: {
        email: user.email,
        username: user.username,
        passwordHash,
        profile: { create: profileData },
      },
    });
  }
  console.log(`Seeded ${USERS.length} users`);
}

async function main() {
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