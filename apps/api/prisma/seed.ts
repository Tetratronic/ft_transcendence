import {PrismaClient} from '@prisma/client'

const prisma = new PrismaClient()

const CATEGORIES = [ {name: 'CTF', slug: 'ctf',
    description: 'Competitions, team recruitment, and challenge discussions'},
    {name: 'News', slug: 'news',
    description: 'Cybersecurity news, vulnerabilities, and advisories'},
    {name: 'Learning', slug: 'learning',
    description: 'Courses, books, videos, repos, and tools'},
    {name: 'General', slug: 'general',
    description: "Everything that doesn't fit elsewhere"}, ];

async function main() {
    for(const category of CATEGORIES) {
        await prisma.category.upsert({
            where: { slug: category.slug },     // look up by slug
            update: {},                         // exists already
            create: category,                   // missing create it
        });
    }
    console.log(`Seedes ${CATEGORIES.length} categories`)
}

main()
    .finally(() => prisma.$disconnect());