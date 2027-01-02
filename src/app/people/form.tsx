import { useLocalSearchParams } from 'expo-router';

import { PersonForm } from '@/screens/people/form';

export default function PersonFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PersonForm personId={id ? Number(id) : undefined} />;
}
