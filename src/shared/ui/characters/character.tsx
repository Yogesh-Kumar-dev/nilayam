import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

import { GREEN_AND_GOLD, neighbour } from './neighbour';
import { CHARACTER_GRID, type CharacterParts, type Item, type Pose } from './types';

const parts: CharacterParts = neighbour(GREEN_AND_GOLD);

// Keyframes from the design, as shares of one round of knocking.
const ARM = {
  at: [0, 0.08, 0.12, 0.17, 0.22, 0.27, 0.32, 0.38, 1],
  turn: [-16, -16, 9, -14, 9, -14, 9, -16, -16],
};
const MARKS = {
  at: [0, 0.1, 0.12, 0.15, 0.18, 0.2, 0.22, 0.25, 0.28, 0.3, 0.32, 0.36, 0.42, 1],
  show: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
};

const at = (x: number, y: number) =>
  `${(x / CHARACTER_GRID.width) * 100}% ${(y / CHARACTER_GRID.height) * 100}%`;

/** A pendulum between -1 and 1. */
function useSway(duration: number) {
  const sway = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const half = { duration: duration / 2, easing: Easing.inOut(Easing.sin) };
    sway.set(-1);
    sway.set(withRepeat(withSequence(withTiming(1, half), withTiming(-1, half)), -1));
  }, [sway, duration, still]);
  return sway;
}

const Picture = memo(function Picture({ xml }: { xml: string }) {
  return (
    <SvgXml
      width="100%"
      height="100%"
      xml={`<svg viewBox="0 0 ${CHARACTER_GRID.width} ${CHARACTER_GRID.height}">${xml}</svg>`}
    />
  );
});

type LayerProps = { children: ReactNode; style?: ViewStyle | object };
const Layer = ({ children, style }: LayerProps) => (
  <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>
);

type Props = {
  /** Height follows from it. */
  width: number;
  pose: Pose;
  item?: Item;
  /** From `useBeat`, so the door can move in time with her hand. */
  beat: SharedValue<number>;
};

/** The one who knocks. Decorative: the words beside it say the same. */
export function Character({ width, pose, item, beat }: Props) {
  const breath = useSway(2600);
  const braid = useSway(3200);
  const blink = useSharedValue(1);
  const hop = useSharedValue(0);
  const still = useReducedMotion();

  useEffect(() => {
    if (still) return;
    blink.set(
      withRepeat(
        withSequence(
          withDelay(3900, withTiming(0.1, { duration: 110 })),
          withTiming(1, { duration: 130 }),
        ),
        -1,
      ),
    );
  }, [blink, still]);

  useEffect(() => {
    if (pose !== 'cheer' || still) return;
    const up = (height: number, duration: number) =>
      withSequence(
        withTiming(-height, { duration, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration, easing: Easing.in(Easing.quad) }),
      );
    hop.set(withSequence(up(20, 260), up(7, 150), up(20, 260), up(7, 150)));
  }, [hop, pose, still]);

  const unit = width / CHARACTER_GRID.width;
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (hop.get() - (breath.get() + 1) * 1.5) * unit },
      { scaleY: 1 + (breath.get() + 1) * 0.0075 },
    ],
  }));
  const braidStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${braid.get() * 2.8}deg` }] }));
  const blinkStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.get() }] }));
  const armStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(beat.get(), ARM.at, ARM.turn)}deg` }],
  }));
  const marksStyle = useAnimatedStyle(() => ({
    opacity: interpolate(beat.get(), MARKS.at, MARKS.show),
  }));

  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{ width, height: (width * CHARACTER_GRID.height) / CHARACTER_GRID.width }}
    >
      <View style={[styles.shadow, { height: 14 * unit, borderRadius: 60 * unit }]} />
      <Layer style={[{ transformOrigin: at(104, 248) }, bodyStyle]}>
        <Layer style={[{ transformOrigin: at(76, 104) }, braidStyle]}>
          <Picture xml={parts.braid} />
        </Layer>
        <Layer>
          <Picture
            xml={
              parts.back +
              (pose !== 'cheer' && !item ? parts.left : '') +
              parts.body +
              (item ? parts[item] : '') +
              (pose === 'wait' ? parts.right : '') +
              parts.head +
              (pose === 'cheer' ? parts.laugh : parts.smile)
            }
          />
        </Layer>
        <Layer style={[{ transformOrigin: at(105, 90) }, blinkStyle]}>
          <Picture xml={parts.eyes} />
        </Layer>
        {pose === 'knock' && (
          <Layer style={[{ transformOrigin: at(130, 144) }, armStyle]}>
            <Picture xml={parts.knock} />
          </Layer>
        )}
        {pose === 'cheer' && (
          <Layer>
            <Picture xml={parts.cheer} />
          </Layer>
        )}
      </Layer>
      {pose === 'knock' && (
        <Layer style={marksStyle}>
          <Picture xml={parts.hits} />
        </Layer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    left: '16%',
    width: '55%',
    bottom: '1.5%',
    backgroundColor: colors.shadow,
  },
});
