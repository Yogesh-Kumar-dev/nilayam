import { View } from 'react-native';

import { rooms } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { LOOKS, type Fact } from '../facts';

/** Something Nilayam knows about that day, in the colour of where it comes from. */
export const FactRow = ({ fact: { kind, what, line } }: { fact: Fact }) => (
  <View accessible className="flex-row items-center gap-3 pt-2.5">
    <View
      aria-hidden
      className="h-[40px] w-[34px] items-center justify-center rounded-b-md rounded-t-[17px] pt-0.5"
      style={{ backgroundColor: rooms[LOOKS[kind].room].accent }}
    >
      <Icon name={LOOKS[kind].icon} size={20} />
    </View>
    <View className="flex-1">
      <Text className="font-semibold text-body text-foreground">{what}</Text>
      <Text className="text-meta text-muted">{line}</Text>
    </View>
  </View>
);
