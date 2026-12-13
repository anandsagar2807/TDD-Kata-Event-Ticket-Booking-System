import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventFilters } from '../src/components/EventFilters';

describe('<EventFilters />', () => {
  it('applies trimmed text, category and price filters', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<EventFilters initial={{ page: 1 }} onApply={onApply} />);

    await user.type(screen.getByLabelText(/search/i), '  jazz ');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/min price/i), '50');
    await user.type(screen.getByLabelText(/max price/i), '200');
    await user.click(screen.getByRole('button', { name: /apply/i }));

    expect(onApply).toHaveBeenCalledWith({
      q: 'jazz',
      category: 'concert',
      minPrice: 50,
      maxPrice: 200,
      page: 1,
    });
  });

  it('omits empty values and resets on demand', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<EventFilters initial={{ q: 'rock', minPrice: 10, page: 3 }} onApply={onApply} />);

    await user.click(screen.getByRole('button', { name: /reset/i }));

    expect(onApply).toHaveBeenLastCalledWith({ page: 1 });
    expect(screen.getByLabelText(/search/i)).toHaveValue('');
    expect(screen.getByLabelText(/min price/i)).toHaveValue(null);
  });
});
