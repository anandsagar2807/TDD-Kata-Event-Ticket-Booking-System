import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { bookingsApi } from '../services/api';
import { getErrorMessage, isUnauthorized } from '../services/client';
import { formatDateTime, formatPrice } from '../lib/format';
import { useToast } from '../hooks/useToast';
import { CalendarIcon, CloseIcon, MapPinIcon } from './Icons';
import type { Booking, EventItem } from '../services/types';

interface BookingModalProps {
  event: EventItem;
  open: boolean;
  onClose: () => void;
  onBooked?: (booking: Booking) => void;
}

export function BookingModal({ event, open, onClose, onBooked }: BookingModalProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [ticketCount, setTicketCount] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const maxTickets = Math.min(event.seatsAvailable, 10);

  const mutation = useMutation({
    mutationFn: (count: number) => bookingsApi.book(event.id, count),
    onSuccess: (booking) => {
      showToast(`${booking.ticketCount} ticket(s) booked for ${event.name}`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
      onBooked?.(booking);
      onClose();
    },
    onError: (mutationError) => {
      if (isUnauthorized(mutationError)) {
        showToast('Your session has expired — please sign in again.', 'error');
        onClose();
        navigate('/login', { state: { from: `/events/${event.id}` } });
        return;
      }
      const message = getErrorMessage(mutationError);
      setError(message);
      showToast(message, 'error');
    },
  });

  useEffect(() => {
    if (!open) return;
    setTicketCount(1);
    setError(null);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, event.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const clamp = (value: number) => Math.min(maxTickets, Math.max(1, value));
  const total = event.ticketPrice * ticketCount;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="card w-full max-w-md p-6 animate-pop"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="booking-modal-title" className="text-xl font-bold text-white">
              Book tickets
            </h2>
            <p className="mt-1 text-sm text-slate-400">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg border border-white/10 px-2.5 py-1 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300">
          <span className="flex items-center gap-1.5">
            <MapPinIcon className="h-4 w-4 text-slate-400" />
            {event.venue}
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1.5">
            <CalendarIcon className="h-4 w-4 text-slate-400" />
            {formatDateTime(event.dateTime)}
          </span>
        </div>


        <div className="mt-5">
          <label htmlFor="ticket-count" className="label">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-secondary h-10 w-10 p-0 text-lg"
              onClick={() => setTicketCount((count) => clamp(count - 1))}
              aria-label="Decrease tickets"
            >
              −
            </button>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={maxTickets}
              value={ticketCount}
              onChange={(inputEvent) => setTicketCount(clamp(Number(inputEvent.target.value) || 1))}
              className="input text-center"
            />
            <button
              type="button"
              className="btn-secondary h-10 w-10 p-0 text-lg"
              onClick={() => setTicketCount((count) => clamp(count + 1))}
              aria-label="Increase tickets"
            >
              +
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">Up to {maxTickets} ticket(s) per booking · {event.seatsAvailable} seats left</p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-sm text-slate-400">Total</span>
          <span className="text-2xl font-extrabold text-white" data-testid="booking-total">
            {formatPrice(total)}
          </span>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" className="btn-secondary flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={mutation.isPending || event.seatsAvailable === 0}
            onClick={() => mutation.mutate(ticketCount)}
          >
            {mutation.isPending ? 'Booking…' : `Confirm · ${formatPrice(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
