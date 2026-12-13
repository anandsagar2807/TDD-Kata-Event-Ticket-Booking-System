import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { bookingsApi } from '../services/api';
import { getErrorMessage } from '../services/client';
import { formatDateTime, formatPrice } from '../lib/format';
import { CalendarIcon, MapPinIcon } from '../components/Icons';
import { useToast } from '../hooks/useToast';
import type { Booking } from '../services/types';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: bookings, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bookings'],
    queryFn: bookingsApi.mine,
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancel(bookingId),
    onSuccess: (booking) => {
      showToast(`Booking for ${booking.event.name} cancelled — seats released.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event', booking.eventId] });
    },
    onError: (mutationError) => showToast(getErrorMessage(mutationError), 'error'),
  });

  if (isLoading) return <Spinner label="Loading your bookings" />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;

  const items: Booking[] = bookings ?? [];
  const canCancel = (booking: Booking) => booking.status === 'confirmed' && !booking.event.isPast;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white">My bookings</h1>
          <p className="mt-1 text-sm text-slate-400">Everything you have reserved, in one place.</p>
        </div>
        <Link to="/" className="btn-secondary">
          Browse events
        </Link>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title="You have no bookings yet"
          description="Find an event you love and grab your seats."
          action={
            <Link to="/" className="btn-primary">
              Explore events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((booking) => (
            <article key={booking.id} className="card p-5 animate-fade-up">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-bold text-white">{booking.event.name}</h2>
                    <span
                      className={`badge border ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-500/40 bg-slate-500/15 text-slate-300'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event.isPast && (
                      <span className="badge border border-amber-400/30 bg-amber-500/10 text-amber-200">past</span>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                      {booking.event.venue}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="flex items-center gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </p>
                  <p className="mt-2 text-sm text-slate-300">
                    {booking.ticketCount} ticket(s) · booked {formatDateTime(booking.bookingAt)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">Ref {booking.id.slice(0, 8).toUpperCase()}</p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                  <p className="text-xl font-extrabold text-white">{formatPrice(booking.totalPrice)}</p>
                  <div className="flex gap-2">
                    <Link to={`/events/${booking.eventId}`} className="btn-secondary px-3 py-2 text-xs">
                      View event
                    </Link>
                    {canCancel(booking) && (
                      <button
                        type="button"
                        className="btn-danger px-3 py-2 text-xs"
                        disabled={cancelMutation.isPending}
                        onClick={() => cancelMutation.mutate(booking.id)}
                      >
                        {cancelMutation.isPending ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
