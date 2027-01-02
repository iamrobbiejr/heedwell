import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { BackHandler, Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Backdrop } from '@/components/backdrop';
import { Button } from '@/components/button';
import { PressScale } from '@/components/press-scale';
import { colors, gradients, radius, shadows, spacing } from '@/theme';

import { LevelRing } from './level-ring';
import { useRecording } from './use-recording';

const goHome = (saved?: boolean) =>
  router.dismissTo({ pathname: '/', params: saved ? { saved: String(Date.now()) } : {} });

export function Record() {
  const insets = useSafeAreaInsets();
  const { recorder, status, save, discard, retry } = useRecording();
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });

  useEffect(() => {
    if (status === 'saved') goHome(true);
  }, [status]);

  // Android's back button saves, so nothing said is lost by accident.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (status !== 'recording') return false;
      void save();
      return true;
    });
    return () => subscription.remove();
  }, [status, save]);

  const typeInstead = async () => {
    await discard();
    router.replace('/type');
  };

  const padding = { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg };

  if (status === 'denied' || status === 'failed') {
    return (
      <View style={[styles.screen, padding]}>
      <Backdrop variant="home" />
        <View style={styles.middle}>
          <AppText variant="heading" style={styles.centred}>
            {status === 'denied' ? 'The microphone is off for Heedwell' : 'Recording didn’t start'}
          </AppText>
          <AppText style={styles.centred}>
            {status === 'denied'
              ? 'Turn it on in your phone’s settings to capture by voice. Typing works either way.'
              : 'Another app may be using the microphone.'}
          </AppText>
        </View>
        <View style={styles.choices}>
          <Button variant="primary" title="Type it" onPress={() => router.replace('/type')} />
          {status === 'denied' ? (
            <Button title="Open settings" onPress={() => void Linking.openSettings()} />
          ) : (
            <Button title="Try again" onPress={retry} />
          )}
          <Button title="Close" onPress={() => goHome()} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, padding]}>
      <Backdrop variant="home" />
      <View style={styles.middle}>
        <LevelRing recorder={recorder} />
        <AppText accessibilityLiveRegion="polite">
          {status === 'recording' ? 'Listening. Tap to save.' : status === 'starting' ? 'Getting ready' : 'Saving'}
        </AppText>
        <PressScale
          accessibilityLabel="Stop and save"
          disabled={status !== 'recording'}
          onPress={save}
          style={styles.stop}>
          <SymbolView
            name={{ ios: 'stop.fill', android: 'stop', web: 'stop' }}
            size={34}
            tintColor={colors.white}
          />
        </PressScale>
      </View>
      <View style={styles.row}>
        <Button
          style={styles.half}
          title="Discard"
          onPress={async () => {
            await discard();
            goHome();
          }}
        />
        <Button style={styles.half} title="Type instead" onPress={typeInstead} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.noir, paddingHorizontal: spacing.md },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  centred: { textAlign: 'center' },
  stop: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    backgroundImage: gradients.action,
    boxShadow: shadows.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choices: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
});
