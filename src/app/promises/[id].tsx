import { useLocalSearchParams } from 'expo-router';

import { PromiseDetailsScreen } from '@/screens/promises/details';

export default function PromiseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PromiseDetailsScreen key={id} id={Number(id)} />;
}
