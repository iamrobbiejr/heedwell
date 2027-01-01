// Writes src/content/scriptures.json from the official World English Bible text.
//
// 1. Download and unzip https://ebible.org/Scriptures/eng-web_vpl.zip
// 2. node scripts/import-scriptures.mjs path/to/eng-web_vpl.txt
//
// The name "World English Bible" is a trademark of eBible.org and may only be
// used with unchanged text, so never edit the verses by hand.
import { readFileSync, writeFileSync } from 'node:fs';

// [book code in the eBible file, book name, chapter, first verse, last verse]
const passages = [
  ['1JO', '1 John', 3, 18],
  ['PRO', 'Proverbs', 3, 27],
  ['JAM', 'James', 1, 19],
  ['GAL', 'Galatians', 6, 9],
  ['EPH', 'Ephesians', 4, 32],
  ['1PE', '1 Peter', 4, 8],
  ['PRO', 'Proverbs', 17, 17],
  ['1CO', '1 Corinthians', 13, 4, 7],
  ['1TH', '1 Thessalonians', 5, 11],
];

const file = process.argv[2];
if (!file) throw new Error('Pass the path to eng-web_vpl.txt');

const verses = new Map();
for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
  const match = line.match(/^(\S+ \d+:\d+) (.*)$/);
  if (match) verses.set(match[1], match[2].trim());
}

const scriptures = passages.map(([code, book, chapter, first, last = first]) => {
  const parts = [];
  for (let verse = first; verse <= last; verse++) {
    const text = verses.get(`${code} ${chapter}:${verse}`);
    if (!text) throw new Error(`${book} ${chapter}:${verse} is not in ${file}`);
    parts.push(text);
  }
  const range = last === first ? `${first}` : `${first}-${last}`;
  return {
    id: `web-${code}-${chapter}-${range}`.toLowerCase(),
    reference: `${book} ${chapter}:${range}`,
    text: parts.join(' '),
    translation: 'World English Bible',
  };
});

writeFileSync(
  new URL('../src/content/scriptures.json', import.meta.url),
  `${JSON.stringify(scriptures, null, 2)}\n`
);
console.log(`Imported ${scriptures.length} passages.`);
