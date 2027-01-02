import { useToday } from '@/shared/lib/use-today';
import { TaskScreen } from '@/shared/ui/task-screen';

import { DatesList } from '../components/dates-list';

/** The days in People, on a page of their own for a notification to open. */
export function DaysScreen() {
  const today = useToday();
  return (
    <TaskScreen room="people" title="Days to remember">
      <DatesList key={today} today={today} />
    </TaskScreen>
  );
}
