import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';

import { Text } from '../text';
import {
  BACK_DOOR,
  BACK_DOOR_HANDLE,
  BACK_DOOR_PANEL,
  BACK_DOOR_SHAPE,
  DOOR,
  DOOR_FLOOR,
  DOOR_HANDLE,
  DOOR_PANELS,
  DOOR_SHAPE,
  GRID,
  neighbours,
  WALK,
  type Side,
} from './geometry';

const SIDES = ['left', 'right'] as const;
/** What you walk towards. */
const THROUGH: Record<Side, string> = { left: '13% 62%', right: '87% 62%', ahead: '64% 58%' };
const MIRROR = `matrix(-1 0 0 1 ${GRID.width} 0)`;

function progress(time: number, [from, to]: readonly [number, number]) {
  'worklet';
  return Math.min(1, Math.max(0, (time - from) / (to - from)));
}

type Props = {
  module: string;
  names: readonly string[];
  index: number;
  /** What hangs on the back wall, drawn on the grid. */
  object: ReactNode;
  /** On the left wall in place of its window, when there is no door. */
  picture?: ReactNode;
  width: number;
  /** One grid unit down the screen, in points. */
  scale: number;
  /** The status bar's height. The walls carry on behind it. */
  top: number;
  /** Milliseconds since a door was tapped. */
  time: SharedValue<number>;
  /** Set while walking out through that side, or in. */
  leaving?: Side;
  entering?: boolean;
  onEnter: (index: number, side: Side) => void;
};

/** One room, seen from inside: its name and object ahead, a door on each side. */
export function Scene({
  module,
  names,
  index,
  object,
  picture,
  width,
  scale,
  top,
  time,
  leaving,
  entering,
  onEnter,
}: Props) {
  const { walls, shades } = useRoom();
  const wall = walls[index];
  const shade = shades[index];
  const doors = neighbours(index, names.length);
  const above = top / scale;
  const height = GRID.height * scale + top;

  const style = useAnimatedStyle(() => {
    if (leaving) {
      const p = progress(time.get(), WALK.leave) ** 2;
      return { opacity: 1 - p, transform: [{ scale: 1 + p * 2.2 }] };
    }
    if (entering) {
      const p = 1 - (1 - progress(time.get(), WALK.enter)) ** 2;
      return { opacity: p, transform: [{ scale: 0.55 + p * 0.45 }] };
    }
    return { opacity: 1, transform: [{ scale: 1 }] };
  });
  const origin = leaving ? THROUGH[leaving] : '50% 72%';

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      aria-hidden={leaving !== undefined}
      style={[StyleSheet.absoluteFill, { transformOrigin: origin }, style]}
    >
      <View aria-hidden pointerEvents="none">
        <Svg
          width={width}
          height={height}
          viewBox={`0 ${-above} ${GRID.width} ${GRID.height + above}`}
          preserveAspectRatio="none"
        >
          <Rect y={-above} width={GRID.width} height={GRID.height + above} fill={wall} />
          <Path d={`M0 ${-above}H104V171L0 236ZM390 ${-above}H286V171L390 236Z`} fill={shade} />
          <Path d="M0 237 104 171H286L390 237Z" fill={colors.background} />
          {SIDES.map((side) => {
            const to = doors[side];
            return (
              <G key={side} transform={side === 'right' ? MIRROR : undefined}>
                {to === null ? (
                  (side === 'left' && picture) || <Window />
                ) : (
                  <>
                    <Path d={DOOR_SHAPE} fill={walls[to]} />
                    <Path d={DOOR_FLOOR} fill={colors.background} />
                  </>
                )}
              </G>
            );
          })}
          {doors.ahead === null ? (
            object
          ) : (
            <>
              {/* Smaller, to make room for the door beside it. */}
              <G transform="translate(40.5 58) scale(0.64)">{object}</G>
              <Path d={BACK_DOOR_SHAPE} fill={colors.background} />
            </>
          )}
        </Svg>
      </View>
      <View
        pointerEvents="none"
        // Clear of what is in the corners.
        className="absolute items-center px-14"
        style={{ top: top + 18 * scale, left: 0, right: 0 }}
      >
        <Text maxFontSizeMultiplier={1.1} className="font-semibold text-sub text-foreground">
          {module}
        </Text>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
          className={`font-display text-foreground ${names[index].length < 9 ? 'text-display' : names[index].length < 13 ? 'text-name' : 'text-heading'}`}
        >
          {names[index]}
        </Text>
      </View>
      {SIDES.map((side) => {
        const to = doors[side];
        return to === null ? null : (
          <Door
            key={side}
            side={side}
            name={names[to]}
            color={shades[to]}
            panel={walls[to]}
            across={width / GRID.width}
            down={scale}
            top={top}
            time={time}
            opening={leaving === side}
            onPress={() => onEnter(to, side)}
          />
        );
      })}
      {doors.ahead !== null && (
        <BackDoor
          name={names[doors.ahead]}
          color={shades[doors.ahead]}
          panel={walls[doors.ahead]}
          across={width / GRID.width}
          down={scale}
          top={top}
          time={time}
          opening={leaving === 'ahead'}
          onPress={() => doors.ahead !== null && onEnter(doors.ahead, 'ahead')}
        />
      )}
    </Animated.View>
  );
}

const Window = () => (
  <G stroke={colors.foreground} strokeWidth={3}>
    <Path d="M26 160V104C26 72 78 80 78 114V146Z" fill={colors.background} />
    <Path d="M52 84V153M26 128 78 126" fill="none" />
  </G>
);

type DoorProps = {
  side: 'left' | 'right';
  name: string;
  color: string;
  panel: string;
  across: number;
  down: number;
  top: number;
  time: SharedValue<number>;
  opening: boolean;
  onPress: () => void;
};

/** Swings on its hinge, and stays a little in view. */
function useSwing(time: SharedValue<number>, opening: boolean) {
  return useAnimatedStyle(() => {
    const p = opening ? 1 - (1 - progress(time.get(), WALK.swing)) ** 2 : 0;
    return { transform: [{ scaleX: 1 - p * 0.88 }] };
  });
}

function Door({ side, name, color, panel, across, down, top, time, opening, onPress }: DoorProps) {
  const width = DOOR.width * across;
  const height = DOOR.height * down;
  const swing = useSwing(time, opening);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={name}
      accessibilityState={{ selected: false }}
      onPress={onPress}
      className="absolute active:opacity-80"
      style={{ [side]: DOOR.x * across, top: top + DOOR.y * down, width, height }}
    >
      <Animated.View style={[{ width, height, transformOrigin: side }, swing]}>
        <Svg
          width={width}
          height={height}
          viewBox={`${side === 'left' ? DOOR.x : GRID.width - DOOR.x - DOOR.width} ${DOOR.y} ${DOOR.width} ${DOOR.height}`}
          preserveAspectRatio="none"
        >
          <G transform={side === 'right' ? MIRROR : undefined}>
            <Path d={DOOR_SHAPE} fill={color} />
            <Path d={DOOR_PANELS} fill={panel} />
            <G stroke={colors.foreground} strokeLinecap="round">
              <Path d={DOOR_HANDLE.plate} strokeWidth={6} />
              <Path d={DOOR_HANDLE.lever} strokeWidth={4.5} />
            </G>
          </G>
        </Svg>
        {/* On the upper panel, clear of the handle. Two words go on two lines. */}
        <View
          className={`absolute items-center justify-center ${name.includes(' ') ? 'px-2' : ''}`}
          style={{ top: 28 * down, height: 34 * down, [side]: 0, width: 72 * across }}
        >
          <Text
            maxFontSizeMultiplier={1.1}
            className={`text-center font-bold text-foreground ${name.length > 7 && !name.includes(' ') ? 'text-fine' : 'text-sub'}`}
          >
            {name}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

function BackDoor({ name, color, panel, across, down, top, time, opening, onPress }: Omit<DoorProps, 'side'>) {
  const width = BACK_DOOR.width * across;
  const height = BACK_DOOR.height * down;
  const swing = useSwing(time, opening);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={name}
      accessibilityState={{ selected: false }}
      onPress={onPress}
      hitSlop={6}
      className="absolute active:opacity-80"
      style={{ left: BACK_DOOR.x * across, top: top + BACK_DOOR.y * down, width, height }}
    >
      <Animated.View style={[{ width, height, transformOrigin: 'left' }, swing]}>
        <Svg
          width={width}
          height={height}
          viewBox={`${BACK_DOOR.x} ${BACK_DOOR.y} ${BACK_DOOR.width} ${BACK_DOOR.height}`}
          preserveAspectRatio="none"
        >
          <Path d={BACK_DOOR_SHAPE} fill={color} />
          <Path d={BACK_DOOR_PANEL} fill={panel} />
          <G stroke={colors.foreground} strokeLinecap="round">
            <Path d={BACK_DOOR_HANDLE.plate} strokeWidth={4} />
            <Path d={BACK_DOOR_HANDLE.lever} strokeWidth={3} />
          </G>
        </Svg>
        <View className="absolute inset-x-0 items-center" style={{ top: '39%' }}>
          <Text
            maxFontSizeMultiplier={1}
            numberOfLines={1}
            className="font-bold text-fine text-foreground"
            style={{ fontSize: Math.min(13, 13 * across) }}
          >
            {name}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}
