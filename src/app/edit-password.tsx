import { useLocalSearchParams } from 'expo-router';

import { PasswordForm } from '@/features/digital/screens/password-form';

export default function EditPasswordRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PasswordForm id={id && /^\d+$/.test(id) ? Number(id) : undefined} />;
}
