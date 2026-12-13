import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EventForm } from '../components/EventForm';
import { ErrorState, Spinner } from '../components/States';
import { formatDateTime, formatPrice } from '../lib/format';
import { useToast } from '../hooks/useToast';
import { eventsApi } from '../services/api';
import { getErrorMessage } from '../services/client';
import type { EventItem, EventPayload } from '../services/types';

export function AdminPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsCount, setSeatsCount] = useState('10');

  const eventsQuery = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => eventsApi.search({ limit: 100, includePast: true }),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
    void queryClient.invalidateQueries({ queryKey: ['events'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: EventPayload) => eventsApi.create(payload),
    onSuccess: (event) => {
      showToast(`Event "${event.name}" created (${event.code}).`, 'success');
      refresh();
    },
    onError: (error) => showToast(getErrorMessage(error), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: EventPayload }) => eventsApi.update(id, payload),
    onSuccess: (event) => {
      showToast(`Event "${event.name}" updated.`, 'success');
      setEditing(null);
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
    },
    onError: (error) => showToast(getErrorMessage(error), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.remove(id),
    onSuccess: () => {
      showToast('Event deleted.', 'success');
      refresh();
      setEditing(null);
    },
    onError: (error) => showToast(getErrorMessage(error), 'error'),
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, count }: { id: string; count: number }) => eventsApi.addSeats(id, count),
    onSuccess: (event) => {
      showToast(`${event.seatsAvailable} seats now available for "${event.name}".`, 'success');
      setSeatsTarget(null);
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
    },
    onError: (error) => showToast(getErrorMessage(error), 'error'),
  });

  const submitForm = async (payload: EventPayload) => {
    if (editing) await updateMutation.mutateAsync({ id: editing.id, payload });
    else await createMutation.mutateAsync(payload);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold text-white">Admin panel</h1>
        <p className="mt-1 text-sm text-slate-400">Create events, adjust seat inventory and manage the catalogue.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <EventForm
            editing={editing}
            isSubmitting={createMutation.isPending || updateMutation.isPending}
            onSubmit={submitForm}
            onCancelEdit={() => setEditing(null)}
          />
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">All events</h2>

          {eventsQuery.isLoading && <Spinner label="Loading events" />}
          {eventsQuery.isError && (
            <ErrorState message={getErrorMessage(eventsQuery.error)} onRetry={() => void eventsQuery.refetch()} />
          )}

          {eventsQuery.data?.events.map((event) => (
            <article key={event.id} className="card p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold text-white">{event.name}</h3>
                    <span className="badge border border-white/10 bg-white/5 font-mono text-[11px] text-slate-300">
                      {event.code}
                    </span>
                    {event.isPast && (
                      <span className="badge border border-amber-400/30 bg-amber-500/10 text-amber-200">past</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {event.category} · {event.venue} · {formatDateTime(event.dateTime)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatPrice(event.ticketPrice)} · {event.seatsAvailable} seats
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setEditing(event)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-secondary px-3 py-1.5 text-xs"
                    onClick={() => {
                      setSeatsTarget(event);
                      setSeatsCount('10');
                    }}
                  >
                    + Seats
                  </button>
                  <button
                    type="button"
                    className="btn-danger px-3 py-1.5 text-xs"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete "${event.name}"? This also removes its bookings.`)) {
                        deleteMutation.mutate(event.id);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {seatsTarget?.id === event.id && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-3 animate-fade-in">
                  <div>
                    <label htmlFor={`seats-${event.id}`} className="label">
                      Seats to add
                    </label>
                    <input
                      id={`seats-${event.id}`}
                      type="number"
                      min={1}
                      className="input w-28"
                      value={seatsCount}
                      onChange={(inputEvent) => setSeatsCount(inputEvent.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={addSeatsMutation.isPending || Number(seatsCount) < 1}
                    onClick={() => addSeatsMutation.mutate({ id: event.id, count: Number(seatsCount) })}
                  >
                    Add
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setSeatsTarget(null)}>
                    Close
                  </button>
                </div>
              )}
            </article>
          ))}

          {eventsQuery.data && eventsQuery.data.events.length === 0 && (
            <p className="card p-6 text-sm text-slate-400">No events yet — create your first one on the left.</p>
          )}
        </section>
      </div>
    </div>
  );
}
