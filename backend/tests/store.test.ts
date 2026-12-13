import { hashPassword } from '../src/lib/auth';
import { MemoryStore } from '../src/data/memoryStore';

describe('MemoryStore transaction', () => {
  it('commits changes when the callback succeeds', async () => {
    const store = new MemoryStore();

    const created = await store.transaction(async (tx) =>
      tx.users.create({ email: 'commit@test.dev', name: 'Commit', password: 'hash' }),
    );

    expect(await store.users.findById(created.id)).not.toBeNull();
  });

  it('rolls back every change when the callback throws', async () => {
    const store = new MemoryStore();
    const original = await store.users.create({ email: 'keep@test.dev', name: 'Keep', password: 'hash' });

    await expect(
      store.transaction(async (tx) => {
        await tx.users.create({ email: 'ghost@test.dev', name: 'Ghost', password: 'hash' });
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(await store.users.findByEmail('ghost@test.dev')).toBeNull();
    expect((await store.users.findById(original.id))?.name).toBe('Keep');
  });

  it('defaults new users to non-admin', async () => {
    const store = new MemoryStore();
    const user = await store.users.create({
      email: 'default@test.dev',
      name: 'Default',
      password: await hashPassword('Password@123'),
    });

    expect(user.isAdmin).toBe(false);
  });

  it('ignores non-numeric code suffixes when calculating the next sequence', async () => {
    const store = new MemoryStore();
    await store.events.create({
      code: 'EVT-2026-ABC',
      name: 'Odd Code',
      venue: 'Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 86_400_000),
      ticketPrice: 10,
      seatsAvailable: 5,
      description: null,
    });

    expect(await store.events.maxCodeSequence('EVT-2026-')).toBe(0);
  });

  it('throws not-found errors for unknown rows', async () => {
    const store = new MemoryStore();

    await expect(store.events.update('missing', { name: 'x' })).rejects.toThrow('Event not found');
    await expect(store.events.remove('missing')).rejects.toThrow('Event not found');
    await expect(store.events.incrementSeats('missing', 1)).rejects.toThrow('Event not found');
    await expect(store.bookings.setStatus('missing', 'cancelled')).rejects.toThrow('Booking not found');
    expect(await store.bookings.findById('missing')).toBeNull();
  });
});
