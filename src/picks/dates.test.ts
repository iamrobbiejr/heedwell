import { addDays, dateKey, daysUntilNextMonday, msUntilMidnight, weekKey } from './dates';

it('uses the local date on both sides of midnight', () => {
  expect(dateKey(new Date(2027, 0, 1, 23, 59, 59))).toBe('2027-01-01');
  expect(dateKey(new Date(2027, 0, 2, 0, 0, 0))).toBe('2027-01-02');
});

it('crosses month and year ends', () => {
  expect(dateKey(addDays(new Date(2026, 11, 31, 23, 30), 1))).toBe('2027-01-01');
  expect(dateKey(addDays(new Date(2028, 1, 28), 1))).toBe('2028-02-29');
});

it('gives every day from Monday to Sunday the same week', () => {
  for (let day = 4; day <= 10; day++) {
    expect(weekKey(new Date(2027, 0, day, 0, 0))).toBe('2027-01-04');
    expect(weekKey(new Date(2027, 0, day, 23, 59))).toBe('2027-01-04');
  }
  expect(weekKey(new Date(2027, 0, 11, 0, 0))).toBe('2027-01-11');
  expect(weekKey(new Date(2027, 0, 1))).toBe('2026-12-28');
});

it('steps one day at a time through a whole year, including clock changes', () => {
  const seen = new Set<string>();
  let date = new Date(2027, 0, 1, 12);
  for (let i = 0; i < 365; i++) {
    seen.add(dateKey(date));
    date = addDays(date, 1);
  }
  expect(seen.size).toBe(365);
  expect(dateKey(date)).toBe('2028-01-01');
});

it('counts the days to the next Monday', () => {
  expect(daysUntilNextMonday(new Date(2027, 0, 4))).toBe(7);
  expect(daysUntilNextMonday(new Date(2027, 0, 10))).toBe(1);
});

it('measures the time left until midnight', () => {
  expect(msUntilMidnight(new Date(2027, 0, 1, 23, 59, 0))).toBe(60_000);
});
