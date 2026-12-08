import { ItemSort } from './models';

const PRICE_FORMAT = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const DAY_MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

export const SORT_OPTIONS: { value: ItemSort; label: string }[] = [
  { value: 'priority', label: 'Priority' },
  { value: 'price', label: 'Price: low to high' },
  { value: 'newest', label: 'Newest' },
];

export function formatPrice(price: number): string {
  return `${PRICE_FORMAT.format(price)} zł`;
}

export function shopDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** "BIRTHDAY · 12 JANUARY" from the occasion and the ISO date; either part may be missing. */
export function occasionLine(occasion: string | null, eventDate: string | null): string {
  const date = eventDate ? DAY_MONTH_FORMAT.format(new Date(`${eventDate}T00:00:00Z`)) : null;
  return [occasion?.trim(), date].filter(Boolean).join(' · ').toUpperCase();
}

export function wishCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'wish' : 'wishes'}`;
}
