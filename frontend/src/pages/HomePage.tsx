import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/Icons';
import { eventsApi } from '../services/api';
import { getErrorMessage } from '../services/client';
import type { EventFilters as Filters } from '../services/types';

const PAGE_SIZE = 9;

export function HomePage() {
  const [filters, setFilters] = useState<Filters>({ page: 1, limit: PAGE_SIZE });

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['events', filters],
    queryFn: () => eventsApi.search(filters),
  });

  const goToPage = (page: number) => {
    setFilters((current) => ({ ...current, page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      <section className="animate-fade-up">
        <p className="badge border border-indigo-400/30 bg-indigo-500/10 text-indigo-200">
          Live events near you
        </p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Book your next <span className="text-indigo-400">unforgettable</span> night out.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-400">
          Concerts, conferences, sports and theatre — pick a seat in seconds and manage every
          booking from one dashboard.
        </p>
      </section>

      <EventFilters key={JSON.stringify(filters)} initial={filters} onApply={setFilters} isFetching={isFetching} />

      {isLoading && <Spinner label="Loading events" />}

      {isError && (
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      )}

      {!isLoading && !isError && data && data.events.length === 0 && (
        <EmptyState
          title="No events match your filters"
          description="Try clearing the search or choosing another category."
          action={
            <button type="button" className="btn-secondary" onClick={() => setFilters({ page: 1, limit: PAGE_SIZE })}>
              Clear filters
            </button>
          }
        />
      )}

      {data && data.events.length > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.events.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>

          <nav className="flex items-center justify-between gap-4" aria-label="Pagination">
            <button
              type="button"
              className="btn-secondary"
              disabled={data.pagination.page <= 1}
              onClick={() => goToPage(data.pagination.page - 1)}
            >
              <ChevronLeftIcon className="h-4 w-4" />
              Previous
            </button>
            <span className="text-sm text-slate-400">
              Page {data.pagination.page} of {data.pagination.totalPages} · {data.pagination.total} events
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={data.pagination.page >= data.pagination.totalPages}
              onClick={() => goToPage(data.pagination.page + 1)}
            >
              Next
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
