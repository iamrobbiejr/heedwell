import { useLocalSearchParams } from 'expo-router';

import { ShareCapture } from '@/screens/share';

export default function ShareScreen() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  return <ShareCapture key={at} />;
}
