import { useLocalSearchParams } from 'expo-router';

import { IssueForm } from '@/features/health/screens/issue-form';

const toId = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : undefined);

export default function IssueRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <IssueForm id={toId(id)} />;
}
