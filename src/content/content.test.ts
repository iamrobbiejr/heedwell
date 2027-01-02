import { lessons, quotes, scriptures, words } from '.';

const lists: [string, readonly object[], string[]][] = [
  ['quotes', quotes, ['id', 'text', 'meaning', 'author', 'source']],
  ['scriptures', scriptures, ['id', 'reference', 'text', 'translation']],
  ['lessons', lessons, ['id', 'title', 'body', 'author', 'source', 'action']],
  ['words', words, ['id', 'word', 'partOfSpeech', 'meaning', 'example']],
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

it('ships only quotes checked against their source', () => {
  expect(quotes.filter((quote) => !quote.verified)).toEqual([]);
});

it('has a quote and a word for every day of a year and a scripture and lesson for every week', () => {
  expect(quotes.length).toBeGreaterThanOrEqual(365);
  expect(words.length).toBeGreaterThanOrEqual(365);
  expect(scriptures.length).toBeGreaterThanOrEqual(52);
  expect(lessons.length).toBeGreaterThanOrEqual(52);
});
