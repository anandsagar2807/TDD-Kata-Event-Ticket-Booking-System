import type { Category } from '../services/types';

export const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export const formatPrice = (value: number) => currency.format(value);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const CATEGORY_META: Record<Category, { label: string; accent: string; dot: string }> = {
  concert: {
    label: 'Concert',
    accent: 'bg-fuchsia-500/10 text-fuchsia-200 border-fuchsia-400/30',
    dot: 'bg-fuchsia-400',
  },
  conference: {
    label: 'Conference',
    accent: 'bg-sky-500/10 text-sky-200 border-sky-400/30',
    dot: 'bg-sky-400',
  },
  sports: {
    label: 'Sports',
    accent: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/30',
    dot: 'bg-emerald-400',
  },
  theatre: {
    label: 'Theatre',
    accent: 'bg-amber-500/10 text-amber-200 border-amber-400/30',
    dot: 'bg-amber-400',
  },
};

/** `datetime-local` input value -> ISO string (local time respected). */
export const toLocalInputValue = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
