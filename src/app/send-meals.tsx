import { useLocalSearchParams } from 'expo-router';

import { SendMealsScreen } from '@/features/meals/screens/send-meals-screen';

export default function SendMealsRoute() {
  const { when } = useLocalSearchParams<{ when?: string }>();
  return <SendMealsScreen tomorrow={when === 'tomorrow'} />;
}
