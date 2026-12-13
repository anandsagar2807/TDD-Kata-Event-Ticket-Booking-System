import { Link } from 'react-router-dom';
import { CalendarIcon, MapPinIcon, TicketIcon } from './Icons';
import { CATEGORY_META, formatDateTime, formatPrice } from '../lib/format';
import type { EventItem } from '../services/types';

export function EventCard({ event, index = 0 }: { event: EventItem; index?: number }) {
  const meta = CATEGORY_META[event.category];
  const unavailable = event.isSoldOut || event.isPast;

  return (
    <article
      className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-indigo-400/40 hover:shadow-glow animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div
        className="relative flex h-32 items-center justify-between bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 px-5"
        aria-hidden="true"
      >
        <span className="text-white/20 transition-transform duration-500 group-hover:scale-110">
          <TicketIcon className="h-11 w-11" strokeWidth={1.2} />
        </span>
        <span className={`badge border ${meta.accent}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
          {meta.label}
        </span>
        <span className="absolute bottom-2 left-5 font-mono text-[11px] tracking-wider text-slate-500">
          {event.code}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-white">{event.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 line-clamp-1 text-sm text-slate-400">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            {event.venue}
          </p>
        </div>

        <p className="flex items-center gap-1.5 text-sm text-slate-300">
          <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {formatDateTime(event.dateTime)}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-lg font-bold text-white">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-xs ${event.isSoldOut ? 'text-rose-300' : 'text-slate-400'}`}>
              {event.isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </p>
          </div>

          <div className="flex gap-2">
            <Link to={`/events/${event.id}`} className="btn-secondary px-3 py-2 text-xs">
              Details
            </Link>
            {unavailable ? (
              <button type="button" className="btn-primary px-3 py-2 text-xs" disabled>
                {event.isPast ? 'Started' : 'Sold out'}
              </button>
            ) : (
              <Link to={`/events/${event.id}?book=1`} className="btn-primary px-3 py-2 text-xs">
                Book now
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
