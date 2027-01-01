const normal = (locale: string) => locale.replace(/_/g, '-').toLowerCase();

/** The same locale if it is there, otherwise the same language from another country. */
export function matchLocale(wanted: string, available: readonly string[]): string | undefined {
  const language = normal(wanted).split('-')[0];
  return (
    available.find((locale) => normal(locale) === normal(wanted)) ??
    available.find((locale) => normal(locale) === `${language}-us`) ??
    available.find((locale) => normal(locale).split('-')[0] === language)
  );
}
