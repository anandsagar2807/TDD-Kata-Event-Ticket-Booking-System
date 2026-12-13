import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const demoEvents = [
  {
    code: `EVT-${new Date().getUTCFullYear()}-001`,
    name: 'Neon Nights Live',
    venue: 'Skyline Arena, Mumbai',
    category: 'concert' as const,
    daysAhead: 14,
    ticketPrice: 1499,
    seatsAvailable: 240,
    description: 'An electrifying night of synth-pop and visuals.',
  },
  {
    code: `EVT-${new Date().getUTCFullYear()}-002`,
    name: 'FutureStack Conference 2026',
    venue: 'HICC, Hyderabad',
    category: 'conference' as const,
    daysAhead: 30,
    ticketPrice: 2499,
    seatsAvailable: 500,
    description: 'Two days of talks from engineers building the future.',
  },
  {
    code: `EVT-${new Date().getUTCFullYear()}-003`,
    name: 'City Derby Finals',
    venue: 'National Stadium',
    category: 'sports' as const,
    daysAhead: 7,
    ticketPrice: 899,
    seatsAvailable: 1200,
    description: 'The rivalry that decides the season.',
  },
  {
    code: `EVT-${new Date().getUTCFullYear()}-004`,
    name: 'The Glass Menagerie',
    venue: 'Prithvi Theatre',
    category: 'theatre' as const,
    daysAhead: 21,
    ticketPrice: 599,
    seatsAvailable: 90,
    description: 'A critically acclaimed revival of the classic play.',
  },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
  const userPassword = process.env.SEED_USER_PASSWORD ?? 'User@12345';

  await prisma.user.upsert({
    where: { email: 'admin@tickets.dev' },
    update: { isAdmin: true },
    create: {
      email: 'admin@tickets.dev',
      name: 'Platform Admin',
      password: await bcrypt.hash(adminPassword, 10),
      isAdmin: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@tickets.dev' },
    update: {},
    create: {
      email: 'user@tickets.dev',
      name: 'Demo User',
      password: await bcrypt.hash(userPassword, 10),
    },
  });

  for (const { daysAhead, ...event } of demoEvents) {
    const dateTime = new Date(Date.now() + daysAhead * 86_400_000);
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: { ...event, dateTime },
    });
  }

  console.log('[seed] admin@tickets.dev / %s', adminPassword);
  console.log('[seed] user@tickets.dev / %s', userPassword);
}

main()
  .catch((error) => {
    console.error('[seed] failed', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
