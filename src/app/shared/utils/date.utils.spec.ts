import {
  formatCompletedAt,
  formatCompletedTime,
  getCompletedAtSortValue,
  isCompletedToday,
  isOptionalDateValid,
  isValidDate,
  migrateCompletedAtToIso,
  parseCompletedAt,
  toLocalDateString,
  toLocalTimeString,
} from './date.utils';

describe('date.utils', () => {
  it('should format local date as YYYY-MM-DD using local calendar components', () => {
    const localMidnight = new Date(2026, 10, 22, 0, 30, 0);
    expect(toLocalDateString(localMidnight)).toBe('2026-11-22');
  });

  it('should format local time as HH:mm with zero padding', () => {
    const morning = new Date(2026, 10, 21, 9, 5, 0);
    expect(toLocalTimeString(morning)).toBe('09:05');
  });

  it('should parse legacy tr-TR completedAt string as local Date', () => {
    const parsed = parseCompletedAt('21.11.2026 10:13:45');
    expect(parsed).not.toBeNull();
    expect(parsed!.getFullYear()).toBe(2026);
    expect(parsed!.getMonth()).toBe(10);
    expect(parsed!.getDate()).toBe(21);
    expect(parsed!.getHours()).toBe(10);
    expect(parsed!.getMinutes()).toBe(13);
    expect(parsed!.getSeconds()).toBe(45);
  });

  it('should migrate legacy tr-TR completedAt to ISO 8601 and preserve existing ISO strings', () => {
    const expectedIso = new Date(2026, 10, 21, 10, 13, 0).toISOString();
    expect(migrateCompletedAtToIso('21.11.2026 10:13:00')).toBe(expectedIso);

    const existingIso = '2026-11-21T07:13:00.000Z';
    expect(migrateCompletedAtToIso(existingIso)).toBe(existingIso);
  });

  it('should compute accurate sort timestamps across mixed legacy and ISO formats', () => {
    const olderLegacy = '30.12.2025 18:00:00';
    const newerLegacy = '05.12.2026 09:00:00';
    const newestIso = new Date(2026, 11, 20, 12, 0, 0).toISOString();

    expect(getCompletedAtSortValue(newerLegacy)).toBeGreaterThan(
      getCompletedAtSortValue(olderLegacy),
    );
    expect(getCompletedAtSortValue(newestIso)).toBeGreaterThan(
      getCompletedAtSortValue(newerLegacy),
    );
    expect(getCompletedAtSortValue(undefined)).toBe(0);
  });

  it('should format completedAt and completedTime in local human-readable format', () => {
    const sample = new Date(2026, 10, 21, 10, 13, 0).toISOString();
    expect(formatCompletedAt(sample)).toBe('21.11.2026 10:13');
    expect(formatCompletedTime(sample)).toBe('10:13');
  });

  it('should check isCompletedToday against local calendar day boundaries', () => {
    const now = new Date(2026, 10, 22, 0, 30, 0);
    const sameDayEarly = new Date(2026, 10, 22, 0, 5, 0).toISOString();
    const previousDayLate = new Date(2026, 10, 21, 23, 50, 0).toISOString();

    expect(isCompletedToday(sameDayEarly, now)).toBe(true);
    expect(isCompletedToday(previousDayLate, now)).toBe(false);
  });

  it('should validate YYYY-MM-DD calendar dates within allowed year bounds', () => {
    expect(isValidDate('2000-01-01')).toBe(true);
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2099-12-31')).toBe(true);
    expect(isValidDate('1999-12-31')).toBe(false);
    expect(isValidDate('2100-01-01')).toBe(false);
    expect(isValidDate('2026-02-29')).toBe(false);
    expect(isValidDate('2026-02-31')).toBe(false);
    expect(isValidDate('')).toBe(false);
    expect(isValidDate(undefined)).toBe(false);

    expect(isOptionalDateValid('')).toBe(true);
    expect(isOptionalDateValid(undefined)).toBe(true);
    expect(isOptionalDateValid('2026-06-15')).toBe(true);
    expect(isOptionalDateValid('2026-02-30')).toBe(false);
  });
});
