import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { useLive } from '@/db/use-live';
import { allHints, type Hint } from '@/hints/store';

import { HintCard } from './hint-card';

const order: Hint['status'][] = ['suggested', 'unused', 'done'];

export function Hints() {
  const { data, failed } = useLive(allHints);
  // The newest stays first within each group.
  const hints = data?.toSorted((a, b) => order.indexOf(a.status) - order.indexOf(b.status));

  return (
    <Screen>
      {failed && !hints && <AppText>Your hints didn’t load. Close this and open it again.</AppText>}
      {hints?.length === 0 && (
        <Card label="Hints">
          <AppText variant="heading">Nothing saved yet</AppText>
          <AppText>
            Sort something in your Inbox as a hint. Heedwell brings it up at a good moment.
          </AppText>
        </Card>
      )}
      {hints?.map((hint) => (
        <HintCard key={hint.id} hint={hint} />
      ))}
    </Screen>
  );
}
