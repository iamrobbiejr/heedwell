import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { migrate } from '@/picks/store';
import { colors, radius, spacing } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({ Poppins_600SemiBold, Poppins_700Bold });
  // If the fonts fail, the system font is good enough to carry on.
  const ready = fontsLoaded || fontsError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SQLiteProvider databaseName="heedwell.db" onInit={migrate}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.noir } }} />
      </SQLiteProvider>
    </View>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(() => SplashScreen.hide(), []);
  return (
    <View style={[styles.root, styles.error]}>
      <AppText variant="strong">Heedwell couldn’t open. Your data has not been changed.</AppText>
      <PressScale onPress={retry} style={styles.retry}>
        <AppText variant="strong">Try again</AppText>
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.noir },
  error: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  retry: {
    backgroundColor: colors.navy,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
});
