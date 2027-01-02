import { useLocalSearchParams } from 'expo-router';

import { ExpenseForm } from '@/features/money/screens/expense-form';
import { toId } from '@/shared/lib/to-id';

export default function ExpenseRoute() {
  const { id, paid } = useLocalSearchParams<{ id?: string; paid?: string }>();
  return <ExpenseForm id={toId(id)} paid={toId(paid)} />;
}
