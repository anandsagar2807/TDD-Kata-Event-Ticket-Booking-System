import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../src/components/BookingModal';
import { ToastProvider } from '../src/hooks/useToast';
import { bookingsApi } from '../src/services/api';
import { formatPrice } from '../src/lib/format';
import type { Booking, EventItem } from '../src/services/types';

vi.mock('../src/services/api', () => ({
  bookingsApi: { book: vi.fn() },
}));

const event: EventItem = {
  id: 'evt-1',
  code: 'EVT-2026-001',
  name: 'Neon Nights',
  venue: 'Skyline Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 1499,
  seatsAvailable: 20,
  description: null,
  isPast: false,
  isSoldOut: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const booking: Booking = {
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'evt-1',
  ticketCount: 3,
  totalPrice: 4497,
  status: 'confirmed',
  bookingAt: new Date().toISOString(),
  event,
};

const renderModal = (onClose = vi.fn(), onBooked = vi.fn()) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter>
          <BookingModal event={event} open onClose={onClose} onBooked={onBooked} />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { onClose, onBooked };
};

describe('<BookingModal />', () => {
  beforeEach(() => {
    vi.mocked(bookingsApi.book).mockReset();
  });

  it('updates the total as tickets are added', async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.getByTestId('booking-total')).toHaveTextContent(formatPrice(1499));

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(3);
    expect(screen.getByTestId('booking-total')).toHaveTextContent(formatPrice(4497));
  });

  it('never goes below one ticket', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: /decrease tickets/i }));
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(1);
  });

  it('submits the booking and closes on success', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.book).mockResolvedValue(booking);
    const { onBooked, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm/i }));

    await waitFor(() => expect(bookingsApi.book).toHaveBeenCalledWith('evt-1', 3));
    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(booking));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the API error when booking fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.book).mockRejectedValue(new Error('Not enough seats available'));
    const { onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: /confirm/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available');
    expect(onClose).not.toHaveBeenCalled();
  });
});
