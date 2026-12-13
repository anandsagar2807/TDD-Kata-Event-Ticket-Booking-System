import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { EventCard } from '../src/components/EventCard';
import type { EventItem } from '../src/services/types';

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  code: 'EVT-2026-001',
  name: 'Neon Nights',
  venue: 'Skyline Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 1499,
  seatsAvailable: 20,
  description: 'A great show',
  isPast: false,
  isSoldOut: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

const renderCard = (event: EventItem) =>
  render(
    <MemoryRouter>
      <EventCard event={event} />
    </MemoryRouter>,
  );

describe('<EventCard />', () => {
  it('renders event details and a working book link', () => {
    renderCard(makeEvent());

    expect(screen.getByText('Neon Nights')).toBeInTheDocument();
    expect(screen.getByText(/Skyline Arena/)).toBeInTheDocument();
    expect(screen.getByText('EVT-2026-001')).toBeInTheDocument();
    expect(screen.getByText('20 seats left')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /book now/i })).toHaveAttribute('href', '/events/evt-1?book=1');
  });

  it('disables booking when the event is sold out', () => {
    renderCard(makeEvent({ seatsAvailable: 0, isSoldOut: true }));

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /book now/i })).not.toBeInTheDocument();
    expect(document.body.textContent).toContain('Sold out');
  });

  it('disables booking when the event already started', () => {
    renderCard(makeEvent({ isPast: true }));

    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
