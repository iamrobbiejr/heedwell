import { lessons, quotes, scriptures } from '.';

const lists: [string, readonly object[], string[]][] = [
  ['quotes', quotes, ['id', 'text', 'author', 'source']],
  ['scriptures', scriptures, ['id', 'reference', 'text', 'translation']],
  ['lessons', lessons, ['id', 'title', 'body', 'action']],
];

describe.each(lists)('%s', (_name, entries, fields) => {
  it('has entries with unique ids', () => {
    const ids = entries.map((entry) => (entry as { id: string }).id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has text in every field', () => {
    for (const entry of entries as Record<string, unknown>[]) {
      for (const field of fields) {
        expect({ id: entry.id, field, value: entry[field] }).toEqual({
          id: entry.id,
          field,
          value: expect.stringMatching(/\S/),
        });
      }
    }
  });
});

it('marks every quote as verified or as a placeholder', () => {
  for (const quote of quotes) {
    expect(typeof quote.verified).toBe('boolean');
    if (!quote.verified) expect(quote.text).toMatch(/^Placeholder/);
  }
});
