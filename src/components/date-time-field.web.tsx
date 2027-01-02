import { createElement } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';

import type { DateTimeFieldProps } from './date-time-field';

/** The browser preview only. */
export function DateTimeField({ label, value, onChange, mode = 'datetime' }: DateTimeFieldProps) {
  const type = mode === 'datetime' ? 'datetime-local' : mode;
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return (
    <View>
      <AppText variant="label">{label}</AppText>
      {createElement('input', {
        type,
        'aria-label': label,
        value: local.toISOString().slice(mode === 'time' ? 11 : 0, mode === 'date' ? 10 : 16),
        onChange: (event: { target: { value: string } }) => {
          const picked = event.target.value;
          if (!picked) return;
          const day = local.toISOString().slice(0, 10);
          if (mode === 'date') onChange(new Date(`${picked}T12:00`));
          else onChange(new Date(mode === 'time' ? `${day}T${picked}` : picked));
        },
        style: { fontSize: 16, padding: 12, borderRadius: 12, colorScheme: 'dark' },
      })}
    </View>
  );
}
