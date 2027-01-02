import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet } from 'react-native';

import { inboxCount } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { useLive } from '@/db/use-live';
import { colors, gradients, radius, shadows, spacing } from '@/theme';

export function InboxButton() {
  const { data: count = 0 } = useLive(inboxCount);
  return (
    <PressScale
      accessibilityLabel={`Inbox, ${count} waiting`}
      onPress={() => router.push('/inbox')}
      style={styles.button}>
      <SymbolView
        name={{ ios: 'tray.fill', android: 'inbox', web: 'inbox' }}
        size={22}
        tintColor={colors.white}
      />
      {count > 0 && (
        <AppText variant="strong" style={styles.count}>
          {count}
        </AppText>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundImage: gradients.glass,
    borderWidth: 1,
    borderColor: colors.hairline,
    boxShadow: shadows.glass,
  },
  count: { fontVariant: ['tabular-nums'] },
});
