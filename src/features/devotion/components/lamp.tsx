import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const CLAY = '#DE7F55';
const FLAME = 'M30 3c6 7.5 9 12 9 17a9 9 0 0 1-18 0c0-5 3-9.5 9-17Z';
const BOWL = 'M5 35h50c-1 11-11 19-25 19S6 46 5 35Z';

type Props = {
  on: boolean;
  size?: number;
  /** Flickers, for the one being read. */
  alive?: boolean;
};

/** A small clay lamp. Always beside words that say whether it is lit. */
export function Lamp({ on, size = 42, alive }: Props) {
  const height = size * 0.95;
  return (
    <View aria-hidden style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox="0 0 60 57">
        {on && !alive && (
          <Path
            d={FLAME}
            fill={colors.lit}
            stroke={colors.foreground}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )}
        <Path d="M30 27v9" stroke={colors.foreground} strokeWidth={3} strokeLinecap="round" />
        <Path
          d={BOWL}
          fill={on ? CLAY : colors.background}
          stroke={on ? colors.foreground : colors.off}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </Svg>
      {on && alive && <Flame size={size} height={height} />}
    </View>
  );
}

function Flame({ size, height }: { size: number; height: number }) {
  const still = useReducedMotion();
  const grown = useSharedValue(still ? 1 : 0);
  const flicker = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    grown.set(withTiming(1, { duration: 500, easing: Easing.out(Easing.back(1.6)) }));
    const beat = { duration: 950, easing: Easing.inOut(Easing.quad) };
    flicker.set(withRepeat(withSequence(withTiming(1, beat), withTiming(0, beat)), -1));
  }, [still, grown, flicker]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { scaleX: grown.get() },
      { scaleY: grown.get() * (1 + flicker.get() * 0.09) },
      { skewX: `${flicker.get() * 2}deg` },
    ],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 50%' }, style]}>
      <Svg width={size} height={height} viewBox="0 0 60 57">
        <Path
          d={FLAME}
          fill={colors.lit}
          stroke={colors.foreground}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
