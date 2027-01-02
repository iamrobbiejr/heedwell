import { router } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { useLive } from '@/db/use-live';
import { allHints } from '@/hints/store';

/** Does not say what the hint is: the person it is for may be looking too. */
export function HintCard() {
  const { data: hints } = useLive(allHints);
  const count = hints?.filter((hint) => hint.status === 'suggested').length ?? 0;
  if (count === 0) return null;
  return (
    <Card label="A small surprise">
      <AppText variant="heading">
        {count === 1 ? 'Something you saved is ready' : `${count} things you saved are ready`}
      </AppText>
      <Button variant="inset" title="See it in private" onPress={() => router.push('/hints')} />
    </Card>
  );
}
