import { useEffect, useState, type FormEvent } from 'react';
import { toLocalInputValue } from '../lib/format';
import type { Category, EventItem, EventPayload } from '../services/types';

interface EventFormProps {
  editing: EventItem | null;
  isSubmitting: boolean;
  onSubmit: (payload: EventPayload) => Promise<void>;
  onCancelEdit: () => void;
}

const emptyForm = {
  name: '',
  venue: '',
  category: 'concert' as Category,
  dateTime: toLocalInputValue(new Date(Date.now() + 7 * 86_400_000)),
  ticketPrice: '500',
  seatsAvailable: '100',
  description: '',
};

export function EventForm({ editing, isSubmitting, onSubmit, onCancelEdit }: EventFormProps) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!editing) {
      setForm(emptyForm);
      return;
    }
    setForm({
      name: editing.name,
      venue: editing.venue,
      category: editing.category,
      dateTime: toLocalInputValue(new Date(editing.dateTime)),
      ticketPrice: String(editing.ticketPrice),
      seatsAvailable: String(editing.seatsAvailable),
      description: editing.description ?? '',
    });
  }, [editing]);

  const update = (key: keyof typeof emptyForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    await onSubmit({
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
      description: form.description.trim() || null,
    });
    if (!editing) setForm(emptyForm);
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-4 p-5" noValidate>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">{editing ? 'Edit event' : 'Create event'}</h2>
        {editing && (
          <button type="button" className="text-xs font-semibold text-slate-400 hover:text-white" onClick={onCancelEdit}>
            Cancel edit
          </button>
        )}
      </div>

      <div>
        <label htmlFor="event-name" className="label">
          Name
        </label>
        <input
          id="event-name"
          className="input"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          minLength={3}
          maxLength={100}
          required
        />
      </div>

      <div>
        <label htmlFor="event-venue" className="label">
          Venue
        </label>
        <input
          id="event-venue"
          className="input"
          value={form.venue}
          onChange={(e) => update('venue', e.target.value)}
          minLength={3}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="event-category" className="label">
            Category
          </label>
          <select
            id="event-category"
            className="input"
            value={form.category}
            onChange={(e) => update('category', e.target.value)}
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>
        <div>
          <label htmlFor="event-datetime" className="label">
            Date &amp; time
          </label>
          <input
            id="event-datetime"
            type="datetime-local"
            className="input"
            value={form.dateTime}
            onChange={(e) => update('dateTime', e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="event-price" className="label">
            Ticket price
          </label>
          <input
            id="event-price"
            type="number"
            min={0}
            step="0.01"
            className="input"
            value={form.ticketPrice}
            onChange={(e) => update('ticketPrice', e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="event-seats" className="label">
            Seats
          </label>
          <input
            id="event-seats"
            type="number"
            min={editing ? 0 : 1}
            className="input"
            value={form.seatsAvailable}
            onChange={(e) => update('seatsAvailable', e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="event-description" className="label">
          Description
        </label>
        <textarea
          id="event-description"
          rows={3}
          className="input resize-none"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
      </button>
    </form>
  );
}
