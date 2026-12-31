import { useLocalSearchParams } from 'expo-router';

import { BudgetForm } from '@/features/money/screens/budget-form';

export default function BudgetRoute() {
  const { only } = useLocalSearchParams<{ only?: string }>();
  return <BudgetForm onlyThis={only === 'this'} />;
}
