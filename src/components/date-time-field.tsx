import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { colors, spacing } from '@/theme';

export type DateTimeFieldProps = {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  mode?: 'datetime' | 'date' | 'time';
};

/** Android shows one dialog for the date and one for the time. */
export function DateTimeField({ label, value, onChange, mode = 'datetime' }: DateTimeFieldProps) {
  const [open, setOpen] = useState<'date' | 'time' | null>(null);

  const pick = (picked: Date) => {
    // Each dialog changes only its own half.
    const next = new Date(value);
    if (open === 'date') next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    else next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    setOpen(null);
    onChange(next);
  };

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.row}>
        {mode !== 'time' && (
          <Button
            variant="inset"
            style={styles.button}
            title={value.toLocaleDateString(undefined, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}
            detail="Change date"
            onPress={() => setOpen('date')}
          />
        )}
        {mode !== 'date' && (
          <Button
            variant="inset"
            style={styles.button}
            title={value.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
            detail="Change time"
            onPress={() => setOpen('time')}
          />
        )}
      </View>
      {open && (
        <DateTimePicker
          key={open}
          mode={open}
          value={value}
          minimumDate={open === 'date' ? new Date() : undefined}
          accentColor={colors.cobalt}
          themeVariant="dark"
          onValueChange={(_event, picked) => pick(picked)}
          onDismiss={() => setOpen(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  button: { flex: 1, borderColor: colors.hairline },
});
