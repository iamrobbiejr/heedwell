import type { Database } from '@/db/migrate';
import { allHints, nextHintAt } from '@/hints/store';
import { allPeople, todaysPeople } from '@/people/store';
import { getSettings } from '@/settings/store';

/** Everything `planNudges` needs to know. */
export async function loadFacts(db: Database, now: Date) {
  return {
    someoneToday: (await todaysPeople(db, now)).length > 0,
    people: await allPeople(db),
    occasions: (await allHints(db)).flatMap(({ id, status, occasionDate }) =>
      status === 'unused' && occasionDate ? [{ id, occasionDate }] : []
    ),
    nextHintAt: await nextHintAt(db),
    settings: await getSettings(db),
  };
}
