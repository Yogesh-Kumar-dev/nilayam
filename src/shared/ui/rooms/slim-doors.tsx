import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';

import { Text } from '../text';
import { GRID, SLIM_HEIGHT } from './geometry';
import { Handle } from './handle';
import { HallDoor } from './hall-door';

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
    transform: [{ translateY: (down.get() - 1) * (height + LIGHT + 4) }],
  }));
  const doorWidth =
    ((names.length > 3 ? 74 : names.length > 2 ? 92 : 124) * Math.min(width, 430)) / GRID.width;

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
            panel={walls[i]}
            width={doorWidth}
            open={i === index}
            reachable={shown}
            onPress={() => onEnter(i)}
          />
        ))}
      </View>
      <HallDoor top={top + SLIM_HEIGHT - HALL} height={HALL} reachable={shown} />
    </Animated.View>
  );
}

type DoorProps = {
  name: string;
  color: string;
  panel: string;
  width: number;
  open: boolean;
  reachable: boolean;
  onPress: () => void;
};

const HEIGHT = 70;
/** Smaller, so it stands apart from the module's own. */
const HALL = 60;
const FRAME = 4;
/** How far the light falls onto the page. */
const LIGHT = 20;

/** Shut, it has a handle and its name. Open, its leaf stands inside a lit doorway. */
function SlimDoor({ name, color, panel, width, open, reachable, onPress }: DoorProps) {
  const swing = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    swing.set(withTiming(open ? 1 : 0, { duration: 500, easing: Easing.bezier(0.3, 0.7, 0.2, 1) }));
  }, [open, swing]);
  const two = name.includes(' ') && width < 120;
  // Four doors or a long name leave less room, so the open one stands further back.
  const tight = width < 80 || (name.length > 6 && !two && width < 120);
  const angle = tight ? 82 : 74;
  const leaf = useAnimatedStyle(() => ({
    transform: [{ perspective: 260 }, { rotateY: `${swing.get() * angle}deg` }],
  }));
  const shut = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, swing.get() * 3) }));
  const lit = useAnimatedStyle(() => ({ opacity: Math.max(0, swing.get() * 2 - 1) }));
  const shadow = useAnimatedStyle(() => ({ opacity: swing.get() * 0.14 }));

  const fontSize = width < 66 ? 10 : width < 80 ? 11 : tight ? 12 : name.length > 7 ? 13 : 14;
  const label = (
    <Text
      maxFontSizeMultiplier={1.1}
      className="text-center font-bold text-foreground"
      style={{ fontSize, lineHeight: 18 }}
    >
      {name}
    </Text>
  );
  const id = `light-${name.replace(' ', '-')}`;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={name}
      accessibilityState={{ selected: open }}
      tabIndex={reachable ? 0 : -1}
      onPress={onPress}
      style={{ width, height: HEIGHT }}
    >
      <View style={styles.frame} />
      <View style={styles.doorway}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.lamplight} />
              <Stop offset="0.85" stopColor={colors.background} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[styles.name, { left: tight ? 12 : 28, right: FRAME, top: two ? 20 : 29 }, lit]}
      >
        {label}
      </Animated.View>
      <Animated.View style={[styles.leaf, { backgroundColor: color }, leaf]}>
        <View style={[styles.panel, { backgroundColor: panel }]} />
        <View style={styles.handle}>
          <Handle width={14} />
        </View>
        <Animated.View style={[styles.name, { left: 0, right: 9, top: two ? 14 : 22 }, shut]}>
          {label}
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.shadow, shadow]} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.light, lit]}>
        <Svg width={width + 20} height={LIGHT}>
          <Defs>
            <LinearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.lamplight} />
              <Stop offset="1" stopColor={colors.lamplight} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`M14 0H${width + 6}L${width + 20} ${LIGHT}H0Z`} fill={`url(#${id}-floor)`} />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  frame: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: 42,
    borderTopRightRadius: 42,
    backgroundColor: colors.foreground,
    opacity: 0.24,
  },
  doorway: {
    position: 'absolute',
    top: FRAME,
    right: FRAME,
    bottom: 0,
    left: FRAME,
    overflow: 'hidden',
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    backgroundColor: colors.background,
  },
  leaf: {
    position: 'absolute',
    top: FRAME,
    right: FRAME,
    bottom: 0,
    left: FRAME,
    overflow: 'hidden',
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    transformOrigin: 'left',
  },
  panel: {
    position: 'absolute',
    top: 7,
    right: 15,
    bottom: 7,
    left: 6,
    borderTopLeftRadius: 31,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  handle: { position: 'absolute', top: 33, right: 2 },
  name: { position: 'absolute' },
  shadow: { backgroundColor: colors.foreground },
  light: { position: 'absolute', top: HEIGHT, left: -10 },
});
