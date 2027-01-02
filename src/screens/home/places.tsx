import { router, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { colors, gradients, radius, shadows, spacing } from '@/theme';

const places: { title: string; href: Href; icon: SymbolViewProps['name'] }[] = [
  { title: 'People', href: '/people', icon: { ios: 'person.2.fill', android: 'group', web: 'group' } },
  { title: 'Hints', href: '/hints', icon: { ios: 'gift.fill', android: 'redeem', web: 'redeem' } },
  {
    title: 'Settings',
    href: '/settings',
    icon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  },
];

export function Places() {
  return (
    <View style={styles.row}>
      {places.map(({ title, href, icon }) => (
        <PressScale key={title} onPress={() => router.push(href)} style={styles.place}>
          <SymbolView name={icon} size={22} tintColor={colors.white} />
          <AppText variant="label" style={styles.title}>
            {title}
          </AppText>
        </PressScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  place: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 12,
    backgroundImage: gradients.glass,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.glass,
  },
  title: { color: colors.white },
});
