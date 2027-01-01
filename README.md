# Heedwell

A follow-through app for the people you love. Built with Expo and TypeScript.

```bash
npm install
npx expo start      # scan the code with Expo Go
npm test
npm run typecheck
```

- `src/app` holds routes only. Screens live in `src/screens`, shared pieces in `src/components`.
- `src/theme` holds every colour, size, shadow and duration.
- `src/content` holds the quotes, scriptures and lessons. Never add AI-written quotes or verses.
- `src/picks` decides what shows each day and week, and saves it on the phone.

To change the scripture passages, edit the list in `scripts/import-scriptures.mjs` and follow the steps at its top.
