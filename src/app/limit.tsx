import { useLocalSearchParams } from 'expo-router';

import { LimitForm } from '@/features/digital/screens/limit-form';

export default function LimitRoute() {
  const { app, name } = useLocalSearchParams<{ app?: string; name?: string }>();
  return <LimitForm app={app} name={name} />;
}
