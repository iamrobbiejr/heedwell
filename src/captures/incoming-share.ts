import { clearSharedPayloads, getResolvedSharedPayloadsAsync, getSharedPayloads } from 'expo-sharing';

export type Shared = { text: string; pictures: { uri: string; mimeType: string | null }[] };

/** What another app has shared. Reads links as plain text and never opens them. */
export async function readShared(): Promise<Shared> {
  const payloads = getSharedPayloads();
  const text = payloads
    .filter(({ shareType }) => shareType === 'text' || shareType === 'url')
    .map(({ value }) => value.trim())
    .join('\n')
    .trim();
  // Resolving also fetches links from the internet, so it is only for pictures.
  const hasPicture = payloads.some(({ shareType }) => shareType === 'image');
  const resolved = hasPicture ? await getResolvedSharedPayloadsAsync() : [];
  return {
    text,
    pictures: resolved.flatMap(({ contentUri, contentType, contentMimeType }) =>
      contentUri && contentType === 'image' ? [{ uri: contentUri, mimeType: contentMimeType }] : []
    ),
  };
}

export const clearShared = clearSharedPayloads;
