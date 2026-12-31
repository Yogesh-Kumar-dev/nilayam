import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

import type { DeityName } from './cast';
import { DeityFigure } from './deity';
import { MOMENT_MS, type Item, type Moment } from './deity-types';
import { useMoment } from './use-moment';

/** Drawn at this size, then scaled to the room there is. */
export const DEITY_SCENE = { width: 350, height: 300 };
const DOOR = { width: 236, height: 292 };
const PETALS = ['#F59A2B', '#F2B632', '#E8536A', '#FFFFFF', '#EE8FB0'];
const WATER = '#3E93D6';
const RAY = '#FFC93C';

/** The same every time for the same number, but it looks scattered. */
const spread = (i: number, salt: number) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

type Props = {
  name: DeityName;
  scale: number;
  item?: Item;
  moment?: Moment;
  /** The bells swing faster. */
  ringing?: boolean;
};

/** A lit doorway with temple bells. */
export function DeityScene({ name, scale, item, moment: wanted = 'idle', ringing }: Props) {
  const moment = useMoment(wanted);
  const s = (n: number) => n * scale;
  const petals = moment === 'bless' ? 22 : moment === 'feast' ? 30 : 0;
  const bell = {
    width: s(46),
    fast: ringing || moment === 'feast',
    quiet: moment === 'rest',
  };
  return (
    <View aria-hidden style={{ width: s(DEITY_SCENE.width), height: s(DEITY_SCENE.height) }}>
      <Bell left={s(4)} {...bell} />
      <Bell left={s(DEITY_SCENE.width - 50)} {...bell} late />
      {moment === 'bless' && <Rays size={s(DEITY_SCENE.width)} />}
      <View
        className="absolute bottom-0 items-center justify-end self-center border-foreground"
        style={{
          width: s(DOOR.width),
          height: s(DOOR.height),
          borderWidth: s(4),
          borderTopLeftRadius: s(DOOR.width / 2),
          borderTopRightRadius: s(DOOR.width / 2),
          borderBottomLeftRadius: s(14),
          borderBottomRightRadius: s(14),
          backgroundColor: colors.lamplight,
          paddingBottom: s(4),
        }}
      >
        <DeityFigure name={name} width={s(212)} item={item} moment={moment} />
      </View>
      {petals > 0 && <Falling key={moment} count={petals} scale={scale} ms={MOMENT_MS[moment]} />}
      {moment === 'play' && name === 'ganesha' && <Spray scale={scale} />}
    </View>
  );
}

type BellProps = { left: number; width: number; fast?: boolean; quiet?: boolean; late?: boolean };

function Bell({ left, width, fast, quiet, late }: BellProps) {
  const turn = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    if (quiet) {
      turn.set(withTiming(0, { duration: 900 }));
      return;
    }
    const to = (late ? 1 : -1) * (fast ? 13 : 6);
    turn.set(-to);
    turn.set(
      withRepeat(
        withTiming(to, { duration: fast ? 700 : 1700, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [fast, late, quiet, still, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View style={[styles.bell, { left, width, height: width * 2 }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 60 120">
        <Path d="M30 0v56" stroke="#8A5A12" strokeWidth={4} />
        <Path
          d="M30 52c-6 0-9 4-9 8-9 5-11 16-12 32h42c-1-16-3-27-12-32 0-4-3-8-9-8Z"
          fill="#F2B632"
        />
        <Path d="M6 92h48v7H6Z" fill="#C98A1B" />
        <Circle cx={30} cy={105} r={6} fill="#C98A1B" />
        <Path
          d="M20 66c-3 6-4 12-4 20"
          stroke="#FFE08A"
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

const RAYS = Array.from({ length: 20 }, (_, i) => {
  const at = (r: number, off: number) => {
    const a = (i * 18 * Math.PI) / 180 + off;
    return `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  };
  return `M${at(40, -0.05)}L${at(98, -0.018)}L${at(98, 0.018)}L${at(40, 0.05)}Z`;
}).join('');

/** Light from behind the doorway. */
function Rays({ size }: { size: number }) {
  const run = useRun(MOMENT_MS.bless);
  const style = useAnimatedStyle(() => {
    const t = run.get();
    return {
      opacity: t < 0.2 ? t * 5 : t > 0.75 ? (1 - t) * 4 : 1,
      transform: [{ rotate: `${t * 24}deg` }, { scale: 1 + t * 0.12 }],
    };
  });
  const wide = size * 1.25;
  const place = { left: (size - wide) / 2, top: -size * 0.16, width: wide, height: wide };
  return (
    <Animated.View style={[styles.rays, place, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 200 200">
        <Path d={RAYS} fill={RAY} />
      </Svg>
    </Animated.View>
  );
}

/** From 0 to 1 once. With less motion it stays halfway, where everything shows. */
function useRun(ms: number) {
  const run = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    run.set(still ? 0.5 : withTiming(1, { duration: ms, easing: Easing.linear }));
  }, [ms, run, still]);
  return run;
}

function Falling({ count, scale, ms }: { count: number; scale: number; ms: number }) {
  const run = useRun(ms);
  return Array.from({ length: count }, (_, i) => <Petal key={i} i={i} scale={scale} run={run} />);
}

type BitProps = { i: number; scale: number; run: SharedValue<number> };

function Petal({ i, scale, run }: BitProps) {
  const from = spread(i, 1) * 0.45;
  const side = (spread(i, 2) - 0.5) * 80 * scale;
  const down = (DEITY_SCENE.height + 10) * scale;
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (run.get() - from) / 0.55));
    return {
      opacity: t === 0 ? 0 : t > 0.85 ? (1 - t) / 0.15 : 1,
      transform: [
        { translateX: side * t },
        { translateY: t * down },
        { rotate: `${t * 560 + i * 40}deg` },
      ],
    };
  });
  const look = {
    left: spread(i, 3) * DEITY_SCENE.width * scale,
    width: 14 * scale,
    height: 10 * scale,
    backgroundColor: PETALS[i % PETALS.length],
  };
  return <Animated.View style={[styles.petal, look, style]} />;
}

/** Water from his trunk. */
function Spray({ scale }: { scale: number }) {
  const run = useRun(MOMENT_MS.play);
  return Array.from({ length: 20 }, (_, i) => <Drop key={i} i={i} scale={scale} run={run} />);
}

function Drop({ i, scale, run }: BitProps) {
  const from = 0.22 + i * 0.018;
  const side = (spread(i, 4) - 0.45) * 210 * scale;
  const up = (120 + spread(i, 5) * 60) * scale;
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (run.get() - from) / 0.4));
    return {
      opacity: t === 0 || t === 1 ? 0 : 1,
      transform: [{ translateX: side * t }, { translateY: (-4 * t * (1 - t) + t * t * 0.7) * up }],
    };
  });
  const place = {
    left: (DEITY_SCENE.width / 2 + 12) * scale,
    top: DEITY_SCENE.height * 0.52 * scale,
    width: 9 * scale,
    height: 13 * scale,
  };
  return <Animated.View style={[styles.drop, place, style]} />;
}

const styles = StyleSheet.create({
  bell: { position: 'absolute', top: 0, transformOrigin: 'top' },
  rays: { position: 'absolute' },
  petal: {
    position: 'absolute',
    top: -12,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 9,
    borderBottomLeftRadius: 4,
  },
  drop: { position: 'absolute', borderRadius: 7, backgroundColor: WATER },
});
