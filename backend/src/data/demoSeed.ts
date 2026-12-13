import { hashPassword } from '../lib/auth';
import type { Store } from './store';

/**
 * Seeds the in-memory demo store so the UI is fully explorable without a database.
 * (The real Supabase data is seeded by `prisma/seed.ts`.)
 */
export async function seedDemoData(store: Store): Promise<void> {
  const adminEmail = 'admin@tickets.dev';
  if (await store.users.findByEmail(adminEmail)) return;

  await store.users.create({
    email: adminEmail,
    name: 'Platform Admin',
    password: await hashPassword('Admin@12345'),
    isAdmin: true,
  });
  await store.users.create({
    email: 'user@tickets.dev',
    name: 'Demo User',
    password: await hashPassword('User@12345'),
  });

  const year = new Date().getUTCFullYear();
  const day = 86_400_000;
  const demos = [
    {
      name: 'Neon Nights Live',
      venue: 'Skyline Arena, Mumbai',
      category: 'concert' as const,
      dateTime: new Date(Date.now() + 14 * day),
      ticketPrice: 1499,
      seatsAvailable: 240,
      description: 'An electrifying night of synth-pop and visuals.',
    },
    {
      name: 'FutureStack Conference 2026',
      venue: 'HICC, Hyderabad',
      category: 'conference' as const,
      dateTime: new Date(Date.now() + 30 * day),
      ticketPrice: 2499,
      seatsAvailable: 500,
      description: 'Two days of talks from engineers building the future.',
    },
    {
      name: 'City Derby Finals',
      venue: 'National Stadium',
      category: 'sports' as const,
      dateTime: new Date(Date.now() + 7 * day),
      ticketPrice: 899,
      seatsAvailable: 1200,
      description: 'The rivalry that decides the season.',
    },
    {
      name: 'The Glass Menagerie',
      venue: 'Prithvi Theatre',
      category: 'theatre' as const,
      dateTime: new Date(Date.now() + 21 * day),
      ticketPrice: 599,
      seatsAvailable: 90,
      description: 'A critically acclaimed revival of the classic play.',
    },
  ];

  for (const [index, demo] of demos.entries()) {
    await store.events.create({
      code: `EVT-${year}-${String(index + 1).padStart(3, '0')}`,
      ...demo,
    });
  }

  console.log('[demo] seeded admin@tickets.dev / Admin@12345 and 4 events');
}
