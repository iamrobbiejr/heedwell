import type { Shared } from './incoming-share';

const sample =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="200"%3E%3Crect width="300" height="200" fill="%2317264F"/%3E%3Ccircle cx="150" cy="100" r="60" fill="%23B7C1CC"/%3E%3C/svg%3E';

/** The browser cannot receive shares, so the preview shows a sample picture. */
export const readShared = async (): Promise<Shared> => ({
  text: '',
  pictures: [{ uri: sample, mimeType: 'image/svg+xml' }],
});
export const clearShared = () => {};
