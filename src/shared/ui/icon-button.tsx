import { Pressable, View } from 'react-native';

import { useQuietColor } from '@/shared/theme/room';

import { Icon, type IconName } from './icon';

type Props = { icon: IconName; label: string; onPress: () => void };

/** A square button with only a picture, so its label is spoken. */
export function IconButton({ icon, label, onPress }: Props) {
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-[46px] w-[46px] items-center justify-center rounded-[14px] active:opacity-60"
      style={{ backgroundColor: quiet }}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

/** A picture in a doorway, above a short message. */
export const Doorway = ({ icon, color }: { icon: IconName; color: string }) => (
  <View
    aria-hidden
    className="h-[128px] w-[106px] items-center justify-center self-center rounded-b-[14px] rounded-t-[53px]"
    style={{ backgroundColor: color }}
  >
    <Icon name={icon} size={44} />
  </View>
);
