import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Linking } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { DateTimeField } from '@/components/date-time-field';
import { haptics } from '@/components/haptics';
import { OptionRow } from '@/components/option-row';
import { Screen } from '@/components/screen';
import { ToggleRow } from '@/components/toggle-row';
import type { Database } from '@/db/migrate';
import { dataChanged, useLive } from '@/db/use-live';
import { redrawNextHint } from '@/hints/store';
import { catchUp } from '@/nudges/catch-up';
import { askForReminders, remindersAllowed } from '@/promises/reminders';
import { canLock, unlock } from '@/settings/app-lock';
import { changeSettings, getSettings, type HintPace, type Settings } from '@/settings/store';
import { atMinutes, isQuiet, minutesOf, timeText } from '@/settings/time';
import { deleteEverything, exportEverything } from '@/settings/your-data';

const load = async (db: Database) => ({
  settings: await getSettings(db),
  allowed: await remindersAllowed().catch(() => true),
});

const paces: { value: HintPace; title: string }[] = [
  { value: 'often', title: 'Every 1 to 2 weeks' },
  { value: 'normal', title: 'Every 2 to 4 weeks' },
  { value: 'rarely', title: 'Every 4 to 8 weeks' },
  { value: 'off', title: 'Off' },
];

export function SettingsScreen() {
  const db = useSQLiteContext();
  const { data, failed } = useLive(load);
  const [lockProblem, setLockProblem] = useState<string | null>(null);
  const [dataProblem, setDataProblem] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!data) {
    return (
      <Screen>
        {failed && <AppText>Your settings didn’t load. Go back and try again.</AppText>}
      </Screen>
    );
  }
  const { settings, allowed } = data;

  const change = async (changes: Partial<Settings>) => {
    try {
      await changeSettings(db, changes);
      if (changes.hintPace) await redrawNextHint(db);
    } catch (error) {
      console.error('Could not save the setting', error);
    }
    dataChanged();
    if (changes.peopleOn || changes.checkInOn) {
      await askForReminders().catch((error) => console.warn('Could not ask about reminders', error));
      dataChanged();
    }
    void catchUp(db);
  };

  const time = (label: string, key: 'peopleTime' | 'checkInTime' | 'quietStart' | 'quietEnd') => (
    <DateTimeField
      label={label}
      mode="time"
      value={atMinutes(new Date(), settings[key])}
      onChange={(date) => change({ [key]: minutesOf(date) })}
    />
  );
  const heldBack = (minutes: number) =>
    isQuiet(minutes, settings) && (
      <AppText variant="label">
        That is inside your quiet hours, so it arrives at {timeText(settings.quietEnd)}.
      </AppText>
    );

  const changeLock = async (on: boolean) => {
    setLockProblem(null);
    try {
      if (on && !(await canLock())) {
        setLockProblem('Set up a fingerprint, face or PIN in your phone’s settings first.');
        return;
      }
      // Asked both ways: nobody else can turn it off, and turning it on proves it works.
      if (!(await unlock())) return;
      await change({ appLock: on });
    } catch (error) {
      console.warn('Could not change the lock', error);
      setLockProblem('That didn’t work. Try again.');
    }
  };

  const exportData = async () => {
    setDataProblem(null);
    setExporting(true);
    try {
      await exportEverything(db);
    } catch (error) {
      console.error('Could not export', error);
      setDataProblem('The export didn’t work. Your data has not been changed.');
    }
    setExporting(false);
  };

  const deleteData = async () => {
    setDataProblem(null);
    const sure = await confirm(
      'Delete everything?',
      'This removes every recording, picture, promise, hint, person and setting from Heedwell. It can’t be undone.',
      'Delete everything'
    );
    if (!sure) return;
    try {
      await deleteEverything(db);
    } catch (error) {
      console.error('Could not delete everything', error);
      setDataProblem('Some of it couldn’t be deleted. Try again.');
      dataChanged();
      return;
    }
    haptics.saved();
    dataChanged();
    router.dismissTo('/');
  };

  return (
    <Screen>
      {!allowed && (
        <Card label="Notifications are off">
          <AppText>Heedwell can’t reach you until notifications are on for it.</AppText>
          <Button
            variant="inset"
            title="Open phone settings"
            onPress={() => void Linking.openSettings()}
          />
        </Card>
      )}

      <Card label="Evening check-in">
        <ToggleRow
          title="Ask me once a day"
          detail="“Did they ask for or mention anything today?”"
          value={settings.checkInOn}
          onChange={(checkInOn) => change({ checkInOn })}
        />
        {settings.checkInOn && time('Time', 'checkInTime')}
        {settings.checkInOn && heldBack(settings.checkInTime)}
      </Card>

      <Card label="People">
        <ToggleRow
          title="Suggest who to contact"
          detail="One notification, on days when there is someone"
          value={settings.peopleOn}
          onChange={(peopleOn) => change({ peopleOn })}
        />
        {time('Time, also used for occasions', 'peopleTime')}
        {heldBack(settings.peopleTime)}
      </Card>

      <Card label="Hints">
        <OptionRow
          label="Bring up a surprise hint"
          options={paces}
          value={settings.hintPace}
          onChange={(hintPace) => change({ hintPace })}
        />
      </Card>

      <Card label="Quiet hours">
        <ToggleRow
          title="Keep quiet at night"
          detail="Promises still arrive at the time you chose"
          value={settings.quietOn}
          onChange={(quietOn) => change({ quietOn })}
        />
        {settings.quietOn && time('From', 'quietStart')}
        {settings.quietOn && time('Until', 'quietEnd')}
      </Card>

      <Card label="Privacy">
        <ToggleRow
          title="Lock Heedwell"
          detail="Opens with your fingerprint, face or PIN. Recording something new still works without it."
          value={settings.appLock}
          onChange={changeLock}
        />
        {lockProblem && <AppText accessibilityLiveRegion="polite">{lockProblem}</AppText>}
      </Card>

      <Card label="Your data">
        <AppText>
          Everything stays on this phone. The export is one file that opens in any browser, and
          anyone you give it to can read it.
        </AppText>
        <Button
          variant="inset"
          title={exporting ? 'Preparing your file' : 'Export everything'}
          disabled={exporting}
          onPress={exportData}
        />
        <Button variant="inset" title="Delete everything" onPress={deleteData} />
        {dataProblem && <AppText accessibilityLiveRegion="polite">{dataProblem}</AppText>}
      </Card>
    </Screen>
  );
}
