import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/shared/theme/colors';
import { Character } from '@/shared/ui/characters/character';
import type { Who } from '@/shared/ui/characters/cast';
import type { Item, Pose } from '@/shared/ui/characters/types';
import { useBeat } from '@/shared/ui/characters/use-beat';

/** Drawn at this size, then scaled to the room there is. */
export const SCENE = { width: 350, height: 292 };
const DOOR = { left: 164, width: 186, height: 280 };

const THUD = {
  at: [0, 0.11, 0.13, 0.16, 0.21, 0.23, 0.26, 0.31, 0.33, 0.37, 1],
  move: [0, 0, 3, 0, 0, 3, 0, 0, 3, 0, 0],
};

type Props = {
  who: Who;
  scale: number;
  pose: Pose;
  item?: Item;
  wall: string;
  shade: string;
  open: boolean;
  /** Seen through the open door. */
  children?: ReactNode;
};

/** Someone at the door. It gives a little with each knock, and swings open. */
export function KnockScene({ who, scale, pose, item, wall, shade, open, children }: Props) {
  const beat = useBeat(pose === 'knock');
  const still = useReducedMotion();
  const swing = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    swing.set(
      withTiming(open ? 1 : 0, {
        duration: still ? 0 : 700,
        easing: Easing.bezier(0.3, 0.7, 0.2, 1),
      }),
    );
  }, [open, still, swing]);

  const leaf = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 * scale },
      { rotateY: `${swing.get() * 102}deg` },
      { translateX: interpolate(beat.get(), THUD.at, THUD.move) * scale },
    ],
  }));
  const s = (n: number) => n * scale;
  const arch = (width: number, foot = 0) => ({
    borderTopLeftRadius: s(width / 2),
    borderTopRightRadius: s(width / 2),
    borderBottomLeftRadius: s(foot),
    borderBottomRightRadius: s(foot),
  });

  return (
    <View style={{ width: s(SCENE.width), height: s(SCENE.height) }}>
      <View
        style={{
          position: 'absolute',
          left: s(DOOR.left),
          width: s(DOOR.width),
          height: s(DOOR.height),
        }}
      >
        <View
          className="absolute inset-0 items-center justify-center bg-background"
          style={arch(DOOR.width)}
        >
          {children}
        </View>
        <Animated.View
          aria-hidden
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.hinge, leaf]}
        >
          <View className="flex-1" style={[{ backgroundColor: shade }, arch(DOOR.width)]}>
            <View
              style={[
                {
                  position: 'absolute',
                  left: s(24),
                  right: s(24),
                  top: s(24),
                  height: s(110),
                  backgroundColor: wall,
                },
                arch(DOOR.width - 48, 8),
              ]}
            />
            <View
              style={{
                position: 'absolute',
                left: s(24),
                right: s(24),
                bottom: s(22),
                height: s(86),
                borderRadius: s(8),
                backgroundColor: wall,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: s(6),
                top: s(206),
                width: s(15),
                height: s(15),
                borderRadius: s(8),
                backgroundColor: colors.foreground,
              }}
            />
          </View>
        </Animated.View>
      </View>
      <View className="absolute bottom-0" style={{ left: s(item === 'tray' ? -9 : -20) }}>
        <Character who={who} width={s(item === 'tray' ? 222 : 236)} pose={pose} item={item} beat={beat} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ hinge: { transformOrigin: 'right' } });
