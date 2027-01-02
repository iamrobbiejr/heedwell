import { Card } from '@/components/card';
import type { Database } from '@/db/migrate';
import { useLive } from '@/db/use-live';
import { todaysPeople } from '@/people/store';
import { PersonActions } from '@/screens/people/person-actions';

const load = (db: Database) => todaysPeople(db);

/** At most two people, and nothing at all on a day with nobody to suggest. */
export function PeopleCard() {
  const { data: people, now } = useLive(load);
  if (!people?.length) return null;
  return (
    <Card label="Catch up today">
      {people.map((person) => (
        <PersonActions key={person.id} person={person} now={now} />
      ))}
    </Card>
  );
}
