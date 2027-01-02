import { useGlobalSearchParams, usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Backdrop } from '@/components/backdrop';
import { Button } from '@/components/button';
import { useLive } from '@/db/use-live';
import { unlock } from '@/settings/app-lock';
import { getSettings } from '@/settings/store';
import { colors, spacing } from '@/theme';

/** Long enough to make a call or pick a contact without unlocking again. */
const AWAY_MS = 60_000;

/** These only add something new and show nothing saved, so capturing stays quick. */
const openWithoutUnlocking = ['/record', '/share'];

/** Covers the app until it is unlocked, when the lock is on in Settings. */
export function AppLock({ children }: PropsWithChildren) {
  const { data: settings } = useLive(getSettings);
  const path = usePathname();
  const { saved } = useGlobalSearchParams<{ saved?: string }>();
  const [unlocked, setUnlocked] = useState(false);
  const [away, setAway] = useState(false);
  /** A save from before the app was left, which is no longer news. */
  const [oldSave, setOldSave] = useState<string>();
  const asking = useRef(false);

  // With the lock off everything is open, including the moment it is turned on.
  if (settings?.appLock === false && !unlocked) setUnlocked(true);

  useEffect(() => {
    let leftAt = Date.now();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') {
        leftAt = Date.now();
        setAway(true);
      } else if (status === 'active') {
        if (Date.now() - leftAt > AWAY_MS && !asking.current) {
          setUnlocked(false);
          setOldSave(saved);
        }
        setAway(false);
      }
    });
    return () => subscription.remove();
  }, [saved]);

  const exempt = openWithoutUnlocking.includes(path);
  const locked = settings?.appLock !== false && !unlocked && !exempt;
  const covered = locked || (away && settings?.appLock === true && !exempt);
  const shouldAsk = locked && !away && settings !== undefined;

  const ask = useCallback(() => {
    if (asking.current) return;
    asking.current = true;
    unlock()
      .then((open) => {
        if (open) setUnlocked(true);
      })
      .catch((error) => console.warn('Could not ask to unlock', error))
      .finally(() => {
        asking.current = false;
      });
  }, []);

  useEffect(() => {
    if (shouldAsk) ask();
  }, [shouldAsk, ask]);

  useEffect(() => {
    if (!covered) return;
    // Otherwise Back would move through the screens underneath.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, [covered]);

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        accessibilityElementsHidden={covered}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {covered && (
        <View style={styles.cover}>
          <Backdrop variant="home" />
          {shouldAsk && (
            <>
              {saved && saved !== oldSave && (
                <AppText accessibilityLiveRegion="polite">Saved to your Inbox</AppText>
              )}
              <AppText variant="title">Heedwell is locked</AppText>
              <Button variant="primary" title="Unlock" onPress={ask} style={styles.button} />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    backgroundColor: colors.noir,
  },
  button: { minWidth: 180 },
});
