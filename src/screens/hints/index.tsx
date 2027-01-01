import { useSQLiteContext } from 'expo-sqlite';

import { deleteAudio } from '@/captures/media';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { PlayButton } from '@/components/play-button';
import { Screen } from '@/components/screen';
import { dataChanged, useLive } from '@/db/use-live';
import { allHints, deleteHint, type Hint } from '@/hints/store';
import { whenText } from '@/promises/wording';

export function Hints() {
  const db = useSQLiteContext();
  const { data: hints, now, failed } = useLive(allHints);

  const remove = async (hint: Hint) => {
    if (!(await confirm('Delete this hint?', 'This removes it from your phone.', 'Delete'))) return;
    await deleteHint(db, hint);
    deleteAudio(hint.mediaUri);
    dataChanged();
  };

  return (
    <Screen>
      {failed && !hints && <AppText>Your hints didn’t load. Close this and open it again.</AppText>}
      {hints?.length === 0 && (
        <Card label="Hints">
          <AppText variant="heading">Nothing saved yet</AppText>
          <AppText>Things they say they like, kept for a good moment.</AppText>
        </Card>
      )}
      {hints?.map((hint) => (
        <Card key={hint.id} label={whenText(hint.createdAt, now)}>
          <AppText variant="strong" selectable>
            {hint.title || 'A recording without text'}
          </AppText>
          {hint.mediaUri && <PlayButton mediaUri={hint.mediaUri} />}
          <Button variant="inset" title="Delete" onPress={() => remove(hint)} />
        </Card>
      ))}
    </Screen>
  );
}
