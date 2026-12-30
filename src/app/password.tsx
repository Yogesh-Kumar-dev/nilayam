import { useLocalSearchParams } from 'expo-router';

import { PasswordScreen } from '@/features/digital/screens/password-screen';

export default function PasswordRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PasswordScreen id={id && /^\d+$/.test(id) ? Number(id) : undefined} />;
}
