import { Pressable, View } from 'react-native';

import { formatWeek } from '@/shared/lib/dates';
import { useRoom } from '@/shared/theme/room';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

type Props = {
  title: string;
  /** Shown in words when there is no day picker to show it. */
  week?: string;
  /** To the week before and after, where there is one. */
  onBefore?: () => void;
  onAfter?: () => void;
};

export const WeekTitle = ({ title, week, onBefore, onAfter }: Props) => (
  <View className="min-h-11 flex-row items-center gap-3">
    <Arrow label="Previous week" icon="back" onPress={onBefore} />
    <View className="flex-1 items-center">
      <Text
        accessibilityRole="header"
        className="text-center font-display text-heading text-foreground"
      >
        {title}
      </Text>
      {week && <Text className="text-center text-sub text-muted">{formatWeek(week)}</Text>}
    </View>
    <Arrow label="Next week" icon="forward" onPress={onAfter} />
  </View>
);

type ArrowProps = { label: string; icon: 'back' | 'forward'; onPress?: () => void };

function Arrow({ label, icon, onPress }: ArrowProps) {
  const { tint } = useRoom();
  // Keeps its place, so the title stays in the middle.
  if (!onPress) return <View className="h-11 w-11" />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ backgroundColor: tint }}
      className="h-11 w-11 items-center justify-center rounded-[13px] active:opacity-60"
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}
