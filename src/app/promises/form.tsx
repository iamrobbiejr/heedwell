import { useLocalSearchParams } from 'expo-router';

import { PromiseForm } from '@/screens/promises/form';

export default function PromiseFormScreen() {
  const { id, captureId } = useLocalSearchParams<{ id?: string; captureId?: string }>();
  return (
    <PromiseForm
      promiseId={id ? Number(id) : undefined}
      captureId={captureId ? Number(captureId) : undefined}
    />
  );
}
