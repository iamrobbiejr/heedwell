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
import { DATABASE_NAME, migrate } from '@/db/migrate';
import { AppLock } from '@/screens/app-lock';
import { ReminderListener } from '@/promises/reminder-listener';
import { StartUp } from '@/start-up';
import { colors, radius, spacing, type } from '@/theme';

SplashScreen.preventAutoHideAsync();

/** Home stays underneath when the widget, a share or a reminder opens another screen. */
export const unstable_settings = { anchor: 'index' };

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
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
        <StartUp />
        <AppLock>
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: colors.noir },
              headerStyle: { backgroundColor: colors.noir },
              headerShadowVisible: false,
              headerTintColor: colors.white,
              headerTitleStyle: { fontFamily: type.heading.fontFamily },
              headerBackButtonDisplayMode: 'minimal',
            }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            {/* Swiping it away would skip saving, so it closes with its own buttons. */}
            <Stack.Screen
              name="record"
              options={{ headerShown: false, presentation: 'fullScreenModal', gestureEnabled: false }}
            />
            <Stack.Screen name="type" options={{ title: 'Type it' }} />
            <Stack.Screen name="inbox" options={{ title: 'Inbox' }} />
            <Stack.Screen name="hints" options={{ title: 'Hints' }} />
            <Stack.Screen name="people/index" options={{ title: 'People' }} />
            <Stack.Screen name="people/form" options={{ title: 'Add someone' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen
              name="share"
              options={{ title: 'Save to Heedwell', headerBackVisible: false, gestureEnabled: false }}
            />
            <Stack.Screen name="promises/index" options={{ title: 'Promises' }} />
            <Stack.Screen name="promises/[id]" options={{ title: 'Promise' }} />
            <Stack.Screen name="promises/form" options={{ title: 'New promise' }} />
          </Stack>
        </AppLock>
        <ReminderListener />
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
