import { useLocalSearchParams } from 'expo-router';

import { Home } from '@/screens/home';

export default function HomeScreen() {
  const { saved } = useLocalSearchParams<{ saved?: string }>();
  return <Home saved={saved} />;
}
