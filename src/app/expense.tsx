import { useLocalSearchParams } from 'expo-router';

import { ExpenseForm } from '@/features/money/screens/expense-form';
import { toId } from '@/shared/lib/to-id';

export default function ExpenseRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ExpenseForm id={toId(id)} />;
}
