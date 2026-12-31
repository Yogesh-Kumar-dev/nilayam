import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useRoom } from '@/shared/theme/room';

import { Text } from '../text';
import { GRID, SLIM_HEIGHT } from './geometry';
import { SettingsButton } from './settings-button';

type Props = {
  module: string;
  names: readonly string[];
  index: number;
  width: number;
  top: number;
  shown: boolean;
  onEnter: (index: number) => void;
};

/** Every door in a row, always in the same order. Slides in once the room has scrolled away. */
export function SlimDoors({ module, names, index, width, top, shown, onEnter }: Props) {
  const { walls, shades } = useRoom();
  const height = SLIM_HEIGHT + top;
  const down = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    down.set(withTiming(shown ? 1 : 0, { duration: 280, easing: Easing.out(Easing.quad) }));
  }, [shown, down]);
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: (down.get() - 1) * (height + 12) }],
  }));
  const doorWidth = ((names.length > 3 ? 74 : names.length > 2 ? 92 : 124) * Math.min(width, 430)) / GRID.width;

  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      aria-hidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.bar, { height, backgroundColor: walls[index] }, slide]}
    >
      <View
        accessibilityRole="tablist"
        accessibilityLabel={`${module} rooms`}
        className="flex-1 flex-row items-end justify-between pl-[18px] pr-[60px]"
      >
        {names.map((name, i) => (
          <SlimDoor
            key={name}
            name={name}
            color={shades[i]}
            width={doorWidth}
            open={i === index}
            reachable={shown}
            onPress={() => onEnter(i)}
          />
        ))}
      </View>
      <SettingsButton top={top + 22} reachable={shown} />
    </Animated.View>
  );
}

type DoorProps = {
  name: string;
  color: string;
  width: number;
  open: boolean;
  reachable: boolean;
  onPress: () => void;
};

function SlimDoor({ name, color, width, open, reachable, onPress }: DoorProps) {
  const swing = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    swing.set(withTiming(open ? 1 : 0, { duration: 500, easing: Easing.bezier(0.3, 0.7, 0.2, 1) }));
  }, [open, swing]);
  const leaf = useAnimatedStyle(() => ({
    transform: [{ perspective: 700 }, { rotateY: `${swing.get() * -96}deg` }],
  }));
  const label = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, swing.get() * 2) }));
  // On a narrow phone two words need two lines.
  const paddingTop = name.includes(' ') && width < 86 ? 20 : 30;
  // Four doors leave less room for each name.
  const size = width < 70 ? 'text-fine' : width < 80 ? 'text-meta' : 'text-sub';
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={name}
      accessibilityState={{ selected: open }}
      tabIndex={reachable ? 0 : -1}
      onPress={onPress}
      style={{ width, height: 70 }}
    >
      <View
        className="absolute inset-0 items-center overflow-hidden rounded-t-[40px] bg-background"
        style={{ paddingTop }}
      >
        <Text maxFontSizeMultiplier={1.1} className={`text-center font-bold text-foreground ${size}`}>
          {name}
        </Text>
      </View>
      <Animated.View style={[styles.leaf, { backgroundColor: color, paddingTop }, leaf]}>
        <Animated.View style={label}>
          <Text maxFontSizeMultiplier={1.1} className={`text-center font-semibold text-foreground ${size}`}>
            {name}
          </Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  leaf: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    paddingTop: 30,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    transformOrigin: 'left',
  },
});
