export const MIN_DATE_YEAR = 2000;
export const MAX_DATE_YEAR = 2099;
export const MIN_DATE_VALUE = `${MIN_DATE_YEAR}-01-01`;
export const MAX_DATE_VALUE = `${MAX_DATE_YEAR}-12-31`;

const LEGACY_TR_DATE_REGEX =
  /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalTimeString(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function parseCompletedAt(value?: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const legacyMatch = LEGACY_TR_DATE_REGEX.exec(trimmed);
  if (legacyMatch) {
    const day = parseInt(legacyMatch[1], 10);
    const month = parseInt(legacyMatch[2], 10);
    const year = parseInt(legacyMatch[3], 10);
    const hours = legacyMatch[4] ? parseInt(legacyMatch[4], 10) : 0;
    const minutes = legacyMatch[5] ? parseInt(legacyMatch[5], 10) : 0;
    const seconds = legacyMatch[6] ? parseInt(legacyMatch[6], 10) : 0;

    const parsed = new Date(year, month - 1, day, hours, minutes, seconds);
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    ) {
      return parsed;
    }
    return null;
  }

  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = parseInt(dateOnlyMatch[1], 10);
    const month = parseInt(dateOnlyMatch[2], 10);
    const day = parseInt(dateOnlyMatch[3], 10);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    ) {
      return parsed;
    }
    return null;
  }

  const isoDate = new Date(trimmed);
  return isNaN(isoDate.getTime()) ? null : isoDate;
}

export function migrateCompletedAtToIso(value?: string): string | undefined {
  if (!value) return value;
  if (!LEGACY_TR_DATE_REGEX.test(value.trim())) {
    return value;
  }
  const parsed = parseCompletedAt(value);
  return parsed ? parsed.toISOString() : value;
}

export function getCompletedAtSortValue(value?: string): number {
  const parsed = parseCompletedAt(value);
  return parsed ? parsed.getTime() : 0;
}

export function formatCompletedAt(value?: string): string {
  if (!value) return '';
  const parsed = parseCompletedAt(value);
  if (!parsed) return value;

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  const time = toLocalTimeString(parsed);
  return `${day}.${month}.${year} ${time}`;
}

export function formatCompletedTime(value?: string): string {
  if (!value) return '';
  const parsed = parseCompletedAt(value);
  if (!parsed) return value;
  return toLocalTimeString(parsed);
}

export function isValidDate(dateString: string | undefined): boolean {
  if (!dateString) return false;
  if (!DATE_ONLY_REGEX.test(dateString)) return false;

  const parts = dateString.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);

  if (year < MIN_DATE_YEAR || year > MAX_DATE_YEAR) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() + 1 === month && d.getDate() === day;
}

export function isOptionalDateValid(dateString: string | undefined): boolean {
  if (!dateString) return true;
  return isValidDate(dateString);
}

export function isCompletedToday(value?: string, now: Date = new Date()): boolean {
  const parsed = parseCompletedAt(value);
  if (!parsed) return false;
  return toLocalDateString(parsed) === toLocalDateString(now);
}
