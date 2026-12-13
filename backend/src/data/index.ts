import { env } from '../config/env';
import { MemoryStore } from './memoryStore';
import { PrismaStore } from './prismaStore';
import type { Store } from './store';

let store: Store | undefined;

/**
 * Returns the active data store.
 * - `DATA_STORE=memory` forces the in-memory store (demo / tests, no DB required).
 * - `DATA_STORE=supabase` always uses Prisma (requires DATABASE_URL).
 * - `auto` (default): Supabase when DATABASE_URL is configured, otherwise in-memory.
 */
export function getStore(): Store {
  if (!store) {
    const useMemory =
      env.DATA_STORE === 'memory' || (env.DATA_STORE === 'auto' && !env.DATABASE_URL);
    store = useMemory ? new MemoryStore() : new PrismaStore();
  }
  return store;
}

export type { Store } from './store';
export { MemoryStore } from './memoryStore';
export { PrismaStore } from './prismaStore';
export { seedDemoData } from './demoSeed';

