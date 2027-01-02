import { addPictureCapture, addTextCapture } from '@/captures/store';
import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';
import { addHint } from '@/hints/store';
import { addPerson } from '@/people/store';
import { addPromise } from '@/promises/store';

import { exportPage } from './export-page';
import { changeSettings, defaultSettings, getSettings } from './store';
import { deleteAllRows, readTables } from './tables';

let db: Database;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

async function fill() {
  await addPictureCapture(db, 'Pictures/a.png', 'This <b>lamp</b>');
  await addPromise(db, { title: 'Fix the shelf', note: '', dueAt: 1 }, await addTextCapture(db, 'Shelf'));
  await addHint(db, await addTextCapture(db, 'Likes </script> jazz'), '');
  await addPerson(db, { name: 'Ana', phone: '077', rhythmDays: 7 });
  await changeSettings(db, { appLock: true, checkInTime: 1230 });
}

it('keeps changed settings and the defaults for the rest', async () => {
  expect(await getSettings(db)).toEqual(defaultSettings);
  await changeSettings(db, { appLock: true });
  expect(await getSettings(db)).toEqual({ ...defaultSettings, appLock: true });
});

it('exports everything, with pictures inside and nothing able to break the page', async () => {
  await fill();
  const tables = await readTables(db);
  let page = '';
  for await (const piece of exportPage(tables, async () => 'QUJD', new Date(2027, 0, 4))) page += piece;
  expect(page).toContain('This &lt;b&gt;lamp&lt;/b&gt;');
  expect(page).toContain('src="data:image/png;base64,QUJD"');
  for (const words of ['Fix the shelf', 'Ana', 'Made on 2027-01-04']) expect(page).toContain(words);
  const json = page.match(/id="heedwell-data">(.*)<\/script>/)![1];
  expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(tables)));
  expect(page.match(/<\/script>/g)).toHaveLength(1);
});

it('says so when a file is missing, and still exports the rest', async () => {
  await fill();
  let page = '';
  for await (const piece of exportPage(await readTables(db), async () => null, new Date())) page += piece;
  expect(page).toContain('The file for this is missing.');
  expect(page).toContain('Ana');
});

it('deletes every row in every table, and the app still works afterwards', async () => {
  await fill();
  await deleteAllRows(db);
  const tables = await readTables(db);
  expect(Object.keys(tables)).toEqual(
    expect.arrayContaining(['Capture', 'Promise', 'Hint', 'Person', 'Setting', 'DailyPick', 'DailyWord'])
  );
  expect(Object.values(tables).flat()).toEqual([]);
  expect(await getSettings(db)).toEqual(defaultSettings);
  await fill();
  expect((await readTables(db)).Person).toHaveLength(1);
});
