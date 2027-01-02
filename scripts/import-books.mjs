// Writes src/content/quotes.json and src/content/lessons.json from public domain
// books on Project Gutenberg.
//
// 1. Choose quotes in scripts/quote-passages.txt and lessons in scripts/book-passages.mjs
// 2. node scripts/import-books.mjs path/to/an/empty/folder
//
// Missing books are downloaded into that folder as <number>.txt. A passage is
// accepted only if its exact words are in the book, so nothing can be misquoted.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { books, lessons } from './book-passages.mjs';

const folder = process.argv[2];
if (!folder) throw new Error('Pass a folder for the downloaded books');

/** One line, without the page layout, footnote marks and straight or curly differences. */
const plain = (text) =>
  text
    .replace(/_|\[\d+\]|\{\d+\}/g, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s*(?:--+|—)\s*/g, '—')
    .replace(/\s+/g, ' ')
    .trim();

const typeset = (text) =>
  text
    .replace(/(^|[\s(—])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s(—“])'/g, '$1‘')
    .replace(/'/g, '’')
    // The fables open in capitals: "A WOLF" becomes "A Wolf".
    .replace(/^((?:AN?|THE|SOME|TWO)\s)?([A-Z])([A-Z]{2,}(?:’S)?)\b/, (_all, article = '', first, rest) =>
      article.charAt(0) + article.slice(1).toLowerCase() + first + rest.toLowerCase()
    )
    // A passage may start or stop inside a sentence of the book.
    .replace(/^[a-z]/, (letter) => letter.toUpperCase())
    .replace(/[,;:—]$/, '.')
    .replace(/([a-z’])$/, '$1.');

const loaded = new Map();
async function load(number) {
  if (loaded.has(number)) return loaded.get(number);
  const file = join(folder, `${number}.txt`);
  if (!existsSync(file)) {
    const response = await fetch(`https://www.gutenberg.org/cache/epub/${number}/pg${number}.txt`);
    if (!response.ok) throw new Error(`Book ${number} did not download: ${response.status}`);
    writeFileSync(file, await response.text());
  }
  const text = readFileSync(file, 'utf8');
  const book = plain(text.slice(text.indexOf('*** START'), text.indexOf('*** END')));
  loaded.set(number, book);
  return book;
}

const problems = [];
async function find(number, passage) {
  const wanted = plain(passage);
  const book = await load(number);
  const at = book.indexOf(wanted);
  if (at === -1) {
    // Show the book's own words near the longest matching opening.
    let words = wanted.split(' ');
    while (words.length > 2 && !book.includes(words.join(' '))) words = words.slice(0, -1);
    const near = book.indexOf(words.join(' '));
    problems.push(`${number}: ${wanted}\n    book: ${near < 0 ? '-' : book.slice(near, near + wanted.length + 80)}`);
    return '';
  }
  if (process.argv.includes('--context'))
    console.log(`${number} ...${book.slice(Math.max(0, at - 70), at)}[[${wanted}]]${book.slice(at + wanted.length, at + wanted.length + 50)}...\n`);
  return typeset(book.slice(at, at + wanted.length));
}

const slug = (text) => text.toLowerCase().replace(/[^a-z]+/g, '-').split('-').filter(Boolean).slice(0, 6).join('-');

const quoteEntries = [];
const quoteLines = readFileSync(new URL('quote-passages.txt', import.meta.url), 'utf8').split(/\r?\n/);
let number;
for (const line of quoteLines.slice(quoteLines.findIndex((text) => text.startsWith('## ')))) {
  if (line.startsWith('## ')) number = line.slice(3).trim();
  if (!line.includes(' | ')) continue;
  const book = books[number];
  const [text, meaning, source = book.title] = line.split(' | ');
  quoteEntries.push({
    id: `g${number}-${slug(text)}`,
    text: await find(number, text),
    meaning: typeset(meaning),
    author: book.author,
    source: book.translator ? `${source}, translated by ${book.translator}` : source,
    verified: true,
  });
}

const lessonEntries = [];
for (const { book: number, title, body, action } of lessons) {
  const book = books[number];
  lessonEntries.push({
    id: `g${number}-${slug(title)}`,
    title,
    body: await find(number, body),
    author: book.author,
    source: book.translator ? `${book.title}, translated by ${book.translator}` : book.title,
    action,
  });
}

if (problems.length > 0) {
  console.error(`${problems.length} passages are not in their books:\n${problems.join('\n')}`);
  process.exit(1);
}

const save = (name, entries) =>
  writeFileSync(
    new URL(`../src/content/${name}.json`, import.meta.url),
    `${JSON.stringify(entries, null, 2)}\n`
  );
save('quotes', quoteEntries);
save('lessons', lessonEntries);
console.log(`Imported ${quoteEntries.length} quotes and ${lessonEntries.length} lessons.`);
