import { useLocalSearchParams } from 'expo-router';

import { MedicineForm } from '@/features/health/screens/medicine-form';

const toId = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : undefined);

export default function MedicineRoute() {
  const { id, issue } = useLocalSearchParams<{ id?: string; issue?: string }>();
  return <MedicineForm id={toId(id)} issueId={toId(issue)} />;
}
