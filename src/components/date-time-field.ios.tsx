import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors, spacing } from '@/theme';

import type { DateTimeFieldProps } from './date-time-field';

export function DateTimeField({ label, value, onChange, mode = 'datetime' }: DateTimeFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <DateTimePicker
        mode={mode}
        display="compact"
        value={value}
        minimumDate={mode === 'time' ? undefined : new Date()}
        accentColor={colors.cobalt}
        themeVariant="dark"
        onValueChange={(_event, picked) => onChange(picked)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ field: { gap: spacing.sm, alignItems: 'flex-start' } });
