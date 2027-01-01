import { createElement } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';

import type { DateTimeFieldProps } from './date-time-field';

/** The browser preview only. */
export function DateTimeField({ label, value, onChange }: DateTimeFieldProps) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return (
    <View>
      <AppText variant="label">{label}</AppText>
      {createElement('input', {
        type: 'datetime-local',
        'aria-label': label,
        value: local.toISOString().slice(0, 16),
        onChange: (event: { target: { value: string } }) => {
          if (event.target.value) onChange(new Date(event.target.value));
        },
        style: { fontSize: 16, padding: 12, borderRadius: 12, colorScheme: 'dark' },
      })}
    </View>
  );
}
