import { useToday } from '@/shared/lib/use-today';
import { TaskScreen } from '@/shared/ui/task-screen';

import { DevotionTab } from './devotion-tab';

/** Opened from the niche in the hall. */
export function DevotionScreen() {
  const today = useToday();
  return (
    <TaskScreen room="devotion" title="Devotion">
      <DevotionTab key={today} today={today} />
    </TaskScreen>
  );
}
