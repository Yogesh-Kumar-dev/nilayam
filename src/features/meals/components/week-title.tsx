import { View } from 'react-native';

import { formatWeek } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

type Props = {
  title: string;
  /** Shown in words when there is no day picker to show it. */
  week?: string;
  action?: { label: string; onPress: () => void };
};

export function WeekTitle({ title, week, action }: Props) {
  return (
    <View className="min-h-11 flex-row items-center justify-between gap-3">
      <View className="flex-1">
        <Text accessibilityRole="header" className="font-display text-heading text-foreground">
          {title}
        </Text>
        {week && <Text className="text-sub text-muted">{formatWeek(week)}</Text>}
      </View>
      {action && <Button label={action.label} size="small" onPress={action.onPress} />}
    </View>
  );
}
