import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { haptics } from '@/components/haptics';
import { OptionRow } from '@/components/option-row';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { dataChanged } from '@/db/use-live';
import { catchUp } from '@/nudges/catch-up';
import { pickContact } from '@/people/contacts';
import { MAX_RHYTHM_DAYS, RHYTHMS } from '@/people/rhythm';
import { addPerson, deletePerson, editPerson, getPerson } from '@/people/store';
import { askForReminders } from '@/promises/reminders';

const CUSTOM = 0;
const options = [
  ...RHYTHMS.map(({ days, label }) => ({ value: days as number, title: label })),
  { value: CUSTOM, title: 'My own' },
];

type Draft = { name: string; phone: string; rhythm: number; customDays: string };

export function PersonForm({ personId }: { personId?: number }) {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<Draft | null>(
    personId ? null : { name: '', phone: '', rhythm: 7, customDays: '' }
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!personId) return;
    let open = true;
    getPerson(db, personId).then(
      (person) => {
        if (!open) return;
        if (!person) {
          setProblem('This person is no longer on your list.');
          return;
        }
        const listed = RHYTHMS.some(({ days }) => days === person.rhythmDays);
        setDraft({
          name: person.name,
          phone: person.phone,
          rhythm: listed ? person.rhythmDays : CUSTOM,
          customDays: listed ? '' : String(person.rhythmDays),
        });
      },
      (error) => {
        console.error('Could not open the person', error);
        if (open) setProblem('This didn’t open. Go back and try again.');
      }
    );
    return () => {
      open = false;
    };
  }, [db, personId]);

  const change = (changes: Partial<Draft>) => {
    setProblem(null);
    setDraft((current) => current && { ...current, ...changes });
  };

  const pick = async () => {
    try {
      const picked = await pickContact();
      if (picked.status === 'picked') change({ name: picked.name, phone: picked.phone });
      if (picked.status === 'denied') {
        setProblem('Heedwell can’t open your contacts. You can type the name and number instead.');
      }
    } catch (error) {
      console.warn('Could not read the contact', error);
      setProblem('That contact didn’t open. You can type the name and number instead.');
    }
  };

  const done = () => {
    haptics.saved();
    dataChanged();
    void catchUp(db);
    router.back();
  };

  const save = async () => {
    if (!draft) return;
    const rhythmDays = draft.rhythm === CUSTOM ? Number(draft.customDays) : draft.rhythm;
    if (!Number.isInteger(rhythmDays) || rhythmDays < 1 || rhythmDays > MAX_RHYTHM_DAYS) {
      setProblem(`Choose a number of days from 1 to ${MAX_RHYTHM_DAYS}.`);
      return;
    }
    setSaving(true);
    const details = { name: draft.name, phone: draft.phone, rhythmDays };
    try {
      if (personId) await editPerson(db, personId, details);
      else await addPerson(db, details);
    } catch (error) {
      console.error('Could not save the person', error);
      setProblem('That didn’t save. Nothing you typed is lost.');
      setSaving(false);
      return;
    }
    // Saved already, so a refusal here only means no notification.
    await askForReminders().catch((error) => console.warn('Could not ask about reminders', error));
    done();
  };

  const remove = async () => {
    if (!personId) return;
    const sure = await confirm(
      `Remove ${draft?.name ?? 'this person'}?`,
      'This removes them from Heedwell. Your phone’s contacts stay as they are.',
      'Remove'
    );
    if (!sure) return;
    try {
      await deletePerson(db, personId);
    } catch (error) {
      console.error('Could not remove the person', error);
      setProblem('That didn’t work. Try again.');
      return;
    }
    done();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: personId ? 'Edit person' : 'Add someone' }} />
      {draft && (
        <>
          {!personId && <Button title="Pick from your contacts" onPress={pick} />}
          <Card label="Person">
            <TextField
              label="Name"
              value={draft.name}
              onChangeText={(name) => change({ name })}
              autoCapitalize="words"
              autoCorrect={false}
            />
            <TextField
              label="Phone number (optional)"
              value={draft.phone}
              onChangeText={(phone) => change({ phone })}
              keyboardType="phone-pad"
            />
            <OptionRow
              label="How often would you like to be in touch?"
              options={options}
              value={draft.rhythm}
              onChange={(rhythm) => change({ rhythm })}
            />
            {draft.rhythm === CUSTOM && (
              <TextField
                label="Every how many days?"
                value={draft.customDays}
                onChangeText={(customDays) => change({ customDays })}
                keyboardType="number-pad"
                maxLength={3}
              />
            )}
          </Card>
        </>
      )}
      {problem && <AppText accessibilityLiveRegion="polite">{problem}</AppText>}
      {draft && (
        <Button
          variant="primary"
          title="Save"
          disabled={draft.name.trim() === '' || saving}
          onPress={save}
        />
      )}
      {draft && personId && <Button title="Remove" onPress={remove} />}
    </Screen>
  );
}
