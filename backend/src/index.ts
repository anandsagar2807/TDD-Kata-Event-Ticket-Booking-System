import { createApp } from './app';
import { env } from './config/env';
import { getStore, MemoryStore, seedDemoData } from './data';
import type { Store } from './data/store';

const boot = async () => {
  let store: Store = getStore();

  if (store.kind === 'supabase') {
    try {
      await store.ping();
      // eslint-disable-next-line no-console
      console.log('[api] connected to Supabase/PostgreSQL');
    } catch (error) {
      if (env.NODE_ENV === 'production' || env.DATA_STORE === 'supabase') throw error;
      // eslint-disable-next-line no-console
      console.warn('[api] Supabase unreachable — falling back to the in-memory demo store.');
      // eslint-disable-next-line no-console
      console.warn(`[api] reason: ${String((error as Error).message).split('\n')[0]}`);
      store = new MemoryStore();
    }
  }

  if (store.kind === 'memory') {
    await seedDemoData(store);
  }

  const app = createApp(store);
  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(
      `[api] listening on http://localhost:${env.PORT} (${
        store.kind === 'memory' ? 'in-memory demo store' : 'Supabase/PostgreSQL'
      })`,
    );
  });

  const shutdown = (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`[api] ${signal} received, shutting down...`);
    server.close(() => {
      void store.disconnect().finally(() => process.exit(0));
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

void boot().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[api] failed to start:', error);
  process.exit(1);
});


