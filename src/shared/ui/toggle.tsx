import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/shared/theme/colors';

import { Lines, Tile } from './tile';

type Props = { label: string; value: boolean; onChange: (value: boolean) => void };

/** An on and off switch. `label` is for screen readers. */
export function Toggle({ label, value, onChange }: Props) {
  const on = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(value ? 1 : 0, { duration: 180 }));
  }, [value, on]);
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.off, colors.foreground]),
  }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: on.get() * 20 }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      className="h-11 justify-center active:opacity-70"
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

type RowProps = Props & {
  detail: string;
  /** Without a tile, for the end of a form. */
  plain?: boolean;
};

export function ToggleRow({ label, detail, value, onChange, plain }: RowProps) {
  return (
    <Tile
      className={`flex-row items-center gap-3 ${plain ? 'pt-1.5' : 'px-3.5 py-2.5'}`}
      plain={plain}
    >
      <Lines title={label} lines={[detail]} />
      <Toggle label={label} value={value} onChange={onChange} />
    </Tile>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 32, padding: 4, borderRadius: 11 },
  thumb: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.background },
});
