/**
 * Reporting periods for the Usage page. Months are counted as a single index
 * (year * 12 + month0) so ranges cross year boundaries without special cases.
 */

export type PeriodId =
  | 'this-month'
  | 'last-month'
  | 'this-quarter'
  | 'last-quarter'
  | 'ytd'
  | 'last-year'
  | 'last-12'
  | 'custom';

export const PERIOD_OPTIONS: { id: PeriodId; label: string }[] = [
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
  { id: 'this-quarter', label: 'This quarter' },
  { id: 'last-quarter', label: 'Last quarter' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'last-year', label: 'Last year' },
  { id: 'last-12', label: 'Last 12 months' },
  { id: 'custom', label: 'Custom range' },
];

/** Longest custom range; with the comparison period that's core's 24-month cap */
export const MAX_CUSTOM_MONTHS = 12;

export const toIndex = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return y * 12 + (m - 1);
};
export const toMonth = (index: number) =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;

export const currentMonth = (now = new Date()) => now.toISOString().slice(0, 7);

export interface MonthRange {
  start: number;
  end: number;
}

export function resolvePeriod(
  id: PeriodId,
  custom: { from: string; to: string },
  now = new Date()
): MonthRange {
  const cur = toIndex(currentMonth(now));
  const quarterStart = cur - (cur % 3);
  const yearStart = cur - (cur % 12);
  switch (id) {
    case 'this-month':
      return { start: cur, end: cur };
    case 'last-month':
      return { start: cur - 1, end: cur - 1 };
    case 'this-quarter':
      return { start: quarterStart, end: cur };
    case 'last-quarter':
      return { start: quarterStart - 3, end: quarterStart - 1 };
    case 'ytd':
      return { start: yearStart, end: cur };
    case 'last-year':
      return { start: yearStart - 12, end: yearStart - 1 };
    case 'last-12':
      return { start: cur - 11, end: cur };
    case 'custom': {
      const end = Math.min(toIndex(custom.to), cur);
      const start = Math.max(Math.min(toIndex(custom.from), end), end - MAX_CUSTOM_MONTHS + 1);
      return { start, end };
    }
  }
}

/** The same number of months immediately before */
export const previousRange = ({ start, end }: MonthRange): MonthRange => {
  const len = end - start + 1;
  return { start: start - len, end: start - 1 };
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function rangeLabel({ start, end }: MonthRange): string {
  const y1 = Math.floor(start / 12);
  const y2 = Math.floor(end / 12);
  const m1 = start % 12;
  const m2 = end % 12;
  if (start === end) return `${LONG[m1]} ${y1}`;
  if (y1 === y2 && m1 % 3 === 0 && m2 === m1 + 2) return `Q${m1 / 3 + 1} ${y1}`;
  if (y1 === y2 && m1 === 0 && m2 === 11) return `${y1}`;
  if (y1 === y2) return `${MONTHS[m1]}–${MONTHS[m2]} ${y1}`;
  return `${MONTHS[m1]} ${y1} – ${MONTHS[m2]} ${y2}`;
}
