import { addDays, dateKey } from '@/picks/dates';

type Row = Record<string, string | number | null>;

/** Every table, by name. */
export type Tables = Record<string, Row[]>;

const escape = (text: unknown) =>
  String(text ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!
  );

const day = (at: unknown) => (at ? dateKey(addDays(new Date(Number(at)), 0)) : '');

const types: Record<string, string> = {
  m4a: 'audio/mp4',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};

const HEAD = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Heedwell export</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; color: #111318; }
  article { border: 1px solid #b7c1cc; border-radius: 12px; padding: 1rem; margin: 0 0 1rem; }
  p { margin: 0 0 .5rem; white-space: pre-wrap; }
  small { color: #4a5568; }
  img { max-width: 100%; border-radius: 8px; }
  audio { width: 100%; }
</style>
`;

/**
 * One page that opens in any browser, with the recordings and pictures inside it.
 * It comes in pieces, so a long history does not have to fit in memory at once.
 * The last piece holds every table as JSON, for moving to another app.
 */
export async function* exportPage(
  tables: Tables,
  readMedia: (mediaUri: string) => Promise<string | null>,
  now: Date
): AsyncGenerator<string> {
  const captures = new Map((tables.Capture ?? []).map((row) => [row.id, row]));

  async function media(capture: Row | undefined) {
    if (!capture?.mediaUri) return '';
    const uri = String(capture.mediaUri);
    const data = await readMedia(uri);
    if (data === null) return '<p><small>The file for this is missing.</small></p>';
    const type = types[uri.split('.').pop() ?? ''] ?? 'image/jpeg';
    const source = `data:${type};base64,${data}`;
    return capture.type === 'image'
      ? `<img alt="" src="${source}">`
      : `<audio controls src="${source}"></audio>`;
  }

  async function* section(
    title: string,
    rows: Row[],
    lines: (row: Row) => [main: unknown, ...details: unknown[]],
    captureOf?: (row: Row) => Row | undefined
  ) {
    yield `<h2>${escape(title)} (${rows.length})</h2>\n`;
    for (const row of rows) {
      const [main, ...details] = lines(row);
      yield `<article><p>${escape(main)}</p>`;
      for (const detail of details) if (detail) yield `<p><small>${escape(detail)}</small></p>`;
      if (captureOf) yield await media(captureOf(row));
      yield '</article>\n';
    }
  }

  const ofCapture = (row: Row) => captures.get(row.captureId);

  yield HEAD;
  yield `<h1>Heedwell export</h1>\n<p>Made on ${dateKey(now)}.</p>\n`;
  yield* section(
    'Inbox',
    [...captures.values()].filter(({ status }) => status === 'inbox' || status === 'recording'),
    (row) => [row.text, `Saved ${day(row.createdAt)}`],
    (row) => row
  );
  yield* section(
    'Promises',
    tables.Promise ?? [],
    (row) => [row.title, row.note, `For ${day(row.dueAt)}`, `Status: ${row.status}`],
    ofCapture
  );
  yield* section(
    'Hints',
    tables.Hint ?? [],
    (row) => [
      row.title || ofCapture(row)?.text,
      row.occasionDate && `For ${row.occasionDate}`,
      `Status: ${row.status === 'done' ? 'done' : 'waiting'}`,
    ],
    ofCapture
  );
  yield* section('People', tables.Person ?? [], (row) => [
    row.name,
    row.phone,
    `Every ${row.rhythmDays} days`,
    row.lastContactedAt && `Last in touch ${day(row.lastContactedAt)}`,
  ]);
  const json = JSON.stringify(tables).replace(/</g, '\\u003c');
  yield `<script type="application/json" id="heedwell-data">${json}</script>\n</html>\n`;
}
