export class ValidationError extends Error {}

/**
 * Parses an ISO calendar date like "2026-11-15" into a UTC Date.
 * Throws ValidationError on input that is not a date.
 */
export function parseDate(text: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) throw new ValidationError(`Not an ISO date: ${text}`);

  const [, y, m, d] = match.map(Number);
  if (m < 1 || m > 12) throw new ValidationError(`Invalid month in ${text}`);
  if (d < 1 || d > 31) throw new ValidationError(`Invalid day in ${text}`);

  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
