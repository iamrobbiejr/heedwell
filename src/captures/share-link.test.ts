import { redirectSystemPath } from '@/app/+native-intent';

it('opens the share screen for something shared, and leaves every other link alone', () => {
  const open = (path: string) => redirectSystemPath({ path, initial: true });
  expect(open('heedwell://expo-sharing')).toMatch(/^\/share\?at=\d+$/);
  expect(open('heedwell://record')).toBe('heedwell://record');
  expect(open('/promises/3')).toBe('/promises/3');
});
