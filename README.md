# Heedwell

A follow-through app for the people you love. Built with Expo and TypeScript.

```bash
npm install
npx expo start      # open it in the Heedwell development build
npm test
npm run typecheck
```

- `src/app` holds routes only. Screens live in `src/screens`, shared pieces in `src/components`.
- `src/theme` holds every colour, size, shadow and duration.
- `src/content` holds the quotes, words, scriptures and lessons. Never add AI-written quotes or verses. Quote explanations, lesson titles and actions, and the word meanings and sentences are ours.
- `src/captures` records, saves and transcribes. Recordings are never sent to a speech service.
- `src/promises` holds the two-snooze rule and the reminders.
- `src/db` holds the database migrations. Add new ones at the end and never edit an old one.
- `src/picks` decides what shows each day and week, and saves it on the phone.

Speech to text needs Heedwell installed as its own app, so it does not run in Expo Go:

```bash
npx eas-cli@latest build --platform android --profile preview       # works on its own
npx eas-cli@latest build --platform android --profile development   # loads code from `npx expo start`
```

Quotes and lesson passages come from public domain books. Choose quotes in `scripts/quote-passages.txt` and lessons in `scripts/book-passages.mjs`, then run `node scripts/import-books.mjs <folder>`, which refuses any passage that is not word for word in its book.

To change the scripture passages, edit the list in `scripts/import-scriptures.mjs` and follow the steps at its top.
