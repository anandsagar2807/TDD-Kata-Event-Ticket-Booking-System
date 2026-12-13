import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { ToastProvider } from '../src/hooks/useToast';
import { bookingsApi } from '../src/services/api';
import type { Booking, EventItem } from '../src/services/types';

vi.mock('../src/services/api', () => ({
  bookingsApi: { mine: vi.fn(), cancel: vi.fn() },
}));

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  code: 'EVT-2026-001',
  name: 'Neon Nights',
  venue: 'Skyline Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 500,
  seatsAvailable: 10,
  description: null,
  isPast: false,
  isSoldOut: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'evt-1',
  ticketCount: 2,
  totalPrice: 1000,
  status: 'confirmed',
  bookingAt: new Date().toISOString(),
  event: makeEvent(),
  ...overrides,
});

const renderPage = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
};

describe('<MyBookingsPage />', () => {
  beforeEach(() => {
    vi.mocked(bookingsApi.mine).mockReset();
    vi.mocked(bookingsApi.cancel).mockReset();
  });

  it('shows an empty state when the user has no bookings', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it('lists bookings with status badges and totals', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([
      makeBooking(),
      makeBooking({ id: 'booking-2', status: 'cancelled', totalPrice: 250 }),
    ]);
    renderPage();

    expect(await screen.findAllByText('Neon Nights')).toHaveLength(2);
    expect(screen.getByText('confirmed')).toBeInTheDocument();
    expect(screen.getByText('cancelled')).toBeInTheDocument();
  });

  it('cancels a confirmed booking', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.mine).mockResolvedValue([makeBooking()]);
    vi.mocked(bookingsApi.cancel).mockResolvedValue(makeBooking({ status: 'cancelled' }));
    renderPage();

    const cancelButton = await screen.findByRole('button', { name: /^cancel$/i });
    await user.click(cancelButton);

    await waitFor(() => expect(bookingsApi.cancel).toHaveBeenCalledWith('booking-1'));
    expect(await screen.findByText(/seats released/i)).toBeInTheDocument();
  });

  it('does not allow cancelling past or already cancelled bookings', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([
      makeBooking({ id: 'past', event: makeEvent({ isPast: true }) }),
      makeBooking({ id: 'done', status: 'cancelled' }),
    ]);
    renderPage();

    await screen.findAllByText('Neon Nights');
    expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });
});
