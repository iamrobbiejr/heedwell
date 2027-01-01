import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Share } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { DateTimeField } from '@/components/date-time-field';
import { dropPromise, movePromise, type PromiseItem } from '@/promises/store';
import { defaultDueAt, droppedMessage, movedMessage } from '@/promises/wording';

const NOT_SAVED = 'That didn’t save. Try again.';

/** Opens the phone's share menu. Heedwell never sends anything itself. */
async function tell(message: string) {
  try {
    await Share.share({ message });
  } catch (error) {
    console.warn('Could not open the share menu', error);
  }
}

/** Takes the place of Snooze once it has been used twice. */
export function Choices({
  promise,
  onDone,
  onSettled,
}: {
  promise: PromiseItem;
  onDone: () => void;
  /** Called once the change is saved. */
  onSettled: (left: boolean) => Promise<void>;
}) {
  const db = useSQLiteContext();
  const [choice, setChoice] = useState<'now' | 'move' | null>(null);
  const [date, setDate] = useState(() => new Date(defaultDueAt(new Date())));
  const [problem, setProblem] = useState<string | null>(null);

  const move = async () => {
    const now = Date.now();
    if (date.getTime() <= now) {
      setProblem('That time has passed. Pick a later one.');
      return;
    }
    try {
      await movePromise(db, promise.id, date.getTime());
    } catch (error) {
      console.error('Could not move the promise', error);
      setProblem(NOT_SAVED);
      return;
    }
    await onSettled(false);
    await tell(movedMessage(promise.title, date.getTime(), now));
  };

  const drop = async () => {
    const sure = await confirm(
      'Drop this promise?',
      'It leaves your list. Next you can send a message to tell them.',
      'Drop it'
    );
    if (!sure) return;
    try {
      await dropPromise(db, promise.id);
    } catch (error) {
      console.error('Could not drop the promise', error);
      setProblem(NOT_SAVED);
      return;
    }
    await tell(droppedMessage(promise.title));
    await onSettled(true);
  };

  if (choice === 'now') {
    return (
      <Card key="now" label="Do it now">
        <AppText>Go ahead. This will be here when you’re back.</AppText>
        <Button variant="primary" title="It’s done" onPress={onDone} />
        <Button variant="inset" title="Back to the choices" onPress={() => setChoice(null)} />
      </Card>
    );
  }

  if (choice === 'move') {
    return (
      <Card key="move" label="Pick a new date">
        <DateTimeField
          label="When"
          value={date}
          onChange={(next) => {
            setProblem(null);
            setDate(next);
          }}
        />
        {problem && <AppText accessibilityLiveRegion="polite">{problem}</AppText>}
        <Button variant="primary" title="Save and tell them" onPress={move} />
        <Button variant="inset" title="Back to the choices" onPress={() => setChoice(null)} />
      </Card>
    );
  }

  return (
    <Card key="choices" label="You’ve snoozed this twice">
      <AppText variant="heading">What would you like to do?</AppText>
      <Button variant="inset" title="Do it now" onPress={() => setChoice('now')} />
      <Button
        variant="inset"
        title="Pick a new date"
        detail="and tell them"
        onPress={() => setChoice('move')}
      />
      <Button variant="inset" title="Drop it" detail="and tell them" onPress={drop} />
      {problem && <AppText accessibilityLiveRegion="polite">{problem}</AppText>}
    </Card>
  );
}
