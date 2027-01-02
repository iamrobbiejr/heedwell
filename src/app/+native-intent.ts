/** Something shared to Heedwell arrives as a link to "expo-sharing". */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    // The time makes each share a new screen, even if the last one is still open.
    if (new URL(path).hostname === 'expo-sharing') return `/share?at=${Date.now()}`;
  } catch {
    // Not a full address, so it is already a path inside the app.
  }
  return path;
}
