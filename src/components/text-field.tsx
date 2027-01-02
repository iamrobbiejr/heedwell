import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors, radius, spacing, type } from '@/theme';

export function TextField({
  label,
  style,
  ...props
}: Omit<TextInputProps, 'accessibilityLabel'> & { label: string }) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.silver}
        selectionColor={colors.silver}
        {...props}
        style={[styles.input, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    // No line height: it misplaces the cursor in Android's text boxes.
    fontSize: type.strong.fontSize,
    color: type.strong.color,
    minHeight: 48,
    backgroundColor: colors.recess,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
});
