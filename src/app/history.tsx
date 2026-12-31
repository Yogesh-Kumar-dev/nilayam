import { useLocalSearchParams } from 'expo-router';

import { HistoryForm } from '@/features/household/screens/history-form';
import { toId } from '@/shared/lib/to-id';

export default function HistoryRoute() {
  const { id, thing, due } = useLocalSearchParams<{ id?: string; thing?: string; due?: string }>();
  return <HistoryForm id={toId(id)} thing={toId(thing)} due={toId(due)} />;
}
