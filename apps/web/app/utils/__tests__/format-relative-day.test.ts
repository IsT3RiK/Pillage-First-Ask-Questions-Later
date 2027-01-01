import { describe, expect, test } from 'vitest';
import { formatRelativeDay } from 'app/utils/time';

const intl = {
  date: new Intl.DateTimeFormat('fr-FR', { month: 'long', day: 'numeric' }),
  relativeTime: new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' }),
};

const now = new Date(2026, 11, 30, 23, 50).getTime();

describe(formatRelativeDay, () => {
  test('uses words for today and tomorrow, even across midnight', () => {
    expect(
      formatRelativeDay(new Date(2026, 11, 30, 23, 59).getTime(), now, intl),
    ).toMatch(/^aujourd.hui$/u);
    expect(
      formatRelativeDay(new Date(2026, 11, 31, 0, 5).getTime(), now, intl),
    ).toBe('demain');
  });

  test('uses a localized date for later days', () => {
    expect(
      formatRelativeDay(new Date(2027, 0, 2, 8, 0).getTime(), now, intl),
    ).toBe('2 janvier');
  });
});
