import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookingModal } from '../components/BookingModal';
import { ErrorState, Spinner } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { ChevronLeftIcon, MapPinIcon } from '../components/Icons';
import { CATEGORY_META, formatDateTime, formatPrice } from '../lib/format';
import { eventsApi } from '../services/api';
import { getErrorMessage } from '../services/client';

export function EventDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isBookingOpen, setIsBookingOpen] = useState(searchParams.get('book') === '1');
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: event, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id),
    enabled: Boolean(id),
    retry: 1,
  });

  useEffect(() => {
    const wantsBooking = searchParams.get('book') === '1';
    if (wantsBooking && !user) {
      navigate('/login', { state: { from: `/events/${id}` }, replace: true });
      return;
    }
    setIsBookingOpen(wantsBooking);
  }, [searchParams, user, id, navigate]);

  const closeBooking = () => {
    setIsBookingOpen(false);
    if (searchParams.has('book')) setSearchParams({}, { replace: true });
  };

  const startBooking = () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setIsBookingOpen(true);
  };

  if (isLoading) return <Spinner label="Loading event" />;
  if (isError || !event) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;

  const meta = CATEGORY_META[event.category];
  const unavailable = event.isSoldOut || event.isPast;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ChevronLeftIcon className="h-4 w-4" />
        Back to events
      </Link>

      <section className="card overflow-hidden animate-fade-up">
        <div className="relative flex flex-col gap-3 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 px-6 py-10 sm:px-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge border ${meta.accent}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
              {meta.label}
            </span>
            <span className="badge border border-white/10 bg-white/5 font-mono text-slate-300">{event.code}</span>
            {event.isPast && <span className="badge border border-slate-500/40 bg-slate-500/15 text-slate-300">Event started</span>}
            {event.isSoldOut && <span className="badge border border-rose-400/40 bg-rose-500/15 text-rose-200">Sold out</span>}
          </div>
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{event.name}</h1>
          <p className="flex items-center gap-1.5 text-slate-300">
            <MapPinIcon className="h-4 w-4 text-slate-400" />
            {event.venue}
          </p>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-3 sm:p-8">
          <div>
            <p className="label">Date &amp; time</p>
            <p className="text-sm text-slate-200">{formatDateTime(event.dateTime)}</p>
          </div>
          <div>
            <p className="label">Price per ticket</p>
            <p className="text-sm font-semibold text-white">{formatPrice(event.ticketPrice)}</p>
          </div>
          <div>
            <p className="label">Availability</p>
            <p className={`text-sm ${event.isSoldOut ? 'text-rose-300' : 'text-emerald-300'}`}>
              {event.isSoldOut ? 'No seats left' : `${event.seatsAvailable} seats available`}
            </p>
          </div>

          {event.description && (
            <div className="sm:col-span-3">
              <p className="label">About this event</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{event.description}</p>
            </div>
          )}

          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
            <button type="button" className="btn-primary px-6" disabled={unavailable} onClick={startBooking}>
              {event.isPast ? 'Event has started' : event.isSoldOut ? 'Sold out' : 'Book tickets'}
            </button>
            {!user && !unavailable && <span className="text-xs text-slate-400">Sign in required to complete a booking.</span>}
          </div>
        </div>
      </section>

      <BookingModal
        event={event}
        open={isBookingOpen && Boolean(user) && !unavailable}
        onClose={closeBooking}
        onBooked={() => navigate('/bookings')}
      />
    </div>
  );
}
