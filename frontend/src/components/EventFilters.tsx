import { useState, type FormEvent } from 'react';
import type { Category, EventFilters as Filters } from '../services/types';

const categories: Array<{ value: Category | ''; label: string }> = [
  { value: '', label: 'All categories' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function EventFilters({
  initial,
  onApply,
  isFetching,
}: {
  initial: Filters;
  onApply: (filters: Filters) => void;
  isFetching?: boolean;
}) {
  const [q, setQ] = useState(initial.q ?? '');
  const [category, setCategory] = useState<Category | ''>(initial.category ?? '');
  const [minPrice, setMinPrice] = useState(initial.minPrice?.toString() ?? '');
  const [maxPrice, setMaxPrice] = useState(initial.maxPrice?.toString() ?? '');

  const submit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    onApply({
      q: q.trim() || undefined,
      category: category || undefined,
      minPrice: minPrice === '' ? undefined : Number(minPrice),
      maxPrice: maxPrice === '' ? undefined : Number(maxPrice),
      page: 1,
    });
  };

  const reset = () => {
    setQ('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    onApply({ page: 1 });
  };

  return (
    <form onSubmit={submit} className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end" role="search">
      <div className="sm:col-span-2">
        <label htmlFor="search-q" className="label">
          Search
        </label>
        <input
          id="search-q"
          className="input"
          placeholder="Event or venue name…"
          value={q}
          onChange={(inputEvent) => setQ(inputEvent.target.value)}
        />
      </div>

      <div>
        <label htmlFor="search-category" className="label">
          Category
        </label>
        <select
          id="search-category"
          className="input"
          value={category}
          onChange={(inputEvent) => setCategory(inputEvent.target.value as Category | '')}
        >
          {categories.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="search-min-price" className="label">
          Min price
        </label>
        <input
          id="search-min-price"
          type="number"
          min={0}
          className="input"
          placeholder="0"
          value={minPrice}
          onChange={(inputEvent) => setMinPrice(inputEvent.target.value)}
        />
      </div>

      <div>
        <label htmlFor="search-max-price" className="label">
          Max price
        </label>
        <input
          id="search-max-price"
          type="number"
          min={0}
          className="input"
          placeholder="Any"
          value={maxPrice}
          onChange={(inputEvent) => setMaxPrice(inputEvent.target.value)}
        />
      </div>

      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1" disabled={isFetching}>
          {isFetching ? 'Searching…' : 'Apply'}
        </button>
        <button type="button" className="btn-secondary" onClick={reset}>
          Reset
        </button>
      </div>
    </form>
  );
}
