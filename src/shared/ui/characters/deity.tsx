import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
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

import { deities, type DeityName } from './cast';
import {
  DEITY_GRID,
  type DeityPart,
  type DeityPivots,
  type Item,
  type Moment,
} from './deity-types';

const { x: X, y: Y, width: W, height: H } = DEITY_GRID;
const ease = Easing.inOut(Easing.sin);

const Picture = memo(function Picture({ xml }: { xml: string }) {
  return (
    <SvgXml width="100%" height="100%" xml={`<svg viewBox="${X} ${Y} ${W} ${H}">${xml}</svg>`} />
  );
});

const heightOf = (width: number) => (width * H) / W;

/** For the smallest pictures. */
export function StillDeity({ name, width }: { name: DeityName; width: number }) {
  return (
    <View aria-hidden style={{ width, height: heightOf(width) }}>
      <Picture xml={deities[name].poses.gift.map(([, xml]) => xml).join('')} />
    </View>
  );
}

/** Goes there and back a number of times, and ends where it began. */
function swing(value: SharedValue<number>, to: number, ms: number, times: number, both = false) {
  const go = (v: number) => withTiming(v, { duration: ms, easing: ease });
  value.set(
    withRepeat(
      both ? withSequence(go(to), go(0), go(-to), go(0)) : withSequence(go(to), go(0)),
      times,
    ),
  );
}

/** Goes there, stays, and comes back. */
function hold(value: SharedValue<number>, to: number, ms: number) {
  value.set(
    withSequence(
      withTiming(to, { duration: ms * 0.25, easing: ease }),
      withDelay(ms * 0.5, withTiming(0, { duration: ms * 0.25, easing: ease })),
    ),
  );
}

type Props = {
  name: DeityName;
  /** Height follows from it. */
  width: number;
  item?: Item;
  moment?: Moment;
  /** Sits still until something happens, for a small picture on a busy screen. */
  calm?: boolean;
};

/** Seated on a lotus. Decorative: the words beside it say the same. */
export function DeityFigure({ name, width, item, moment = 'idle', calm }: Props) {
  const { poses, shut, pivots } = deities[name];
  const still = useReducedMotion();
  const breath = useSharedValue(0);
  const lids = useSharedValue(1);
  const lean = useSharedValue(0);
  const hop = useSharedValue(0);
  const bow = useSharedValue(0);
  const ears = useSharedValue(0);
  const limb = useSharedValue(0);
  const hand = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (still || calm) return;
    breath.set(withRepeat(withTiming(1, { duration: 1400, easing: ease }), -1, true));
    lids.set(
      withRepeat(
        withSequence(
          withDelay(3900, withTiming(0.1, { duration: 110 })),
          withTiming(1, { duration: 130 }),
        ),
        -1,
      ),
    );
  }, [breath, calm, lids, still]);

  useEffect(() => {
    if (still) return;
    for (const value of [lean, hop, bow, ears, limb, hand, glow]) value.set(0);
    if (moment === 'idle') {
      if (calm) return;
      swing(ears, 0.18, 1600, -1);
      swing(limb, 0.12, 1700, -1);
    } else if (moment === 'flap') {
      swing(ears, 1, 180, 6);
      swing(bow, 1, 330, 3);
    } else if (moment === 'play') {
      swing(ears, 1, 240, 4);
      hold(limb, 1, 2400);
    } else if (moment === 'dance' || moment === 'feast') {
      const times = moment === 'feast' ? 3 : 2;
      swing(lean, 1, 320, times, true);
      swing(hop, 1, 320, times * 2);
      swing(ears, 1, 320, times * 2);
      swing(limb, 0.5, 320, times * 2);
    } else if (moment === 'bless') {
      hold(hand, 1, 4400);
      hold(glow, 1, 4400);
      hold(bow, 0.7, 4400);
    } else if (moment === 'nod') {
      swing(bow, 1, 480, 2);
    } else {
      swing(bow, 0.8, 1100, 1);
    }
  }, [bow, calm, ears, glow, hand, hop, lean, limb, moment, still]);

  const unit = width / W;
  const whole = useAnimatedStyle(() => ({
    transform: [
      { translateX: lean.get() * 9 * unit },
      { translateY: (bow.get() * 5 - hop.get() * 13) * unit },
      { rotate: `${lean.get() * 5}deg` },
      { scaleY: 1 + breath.get() * 0.012 - bow.get() * 0.025 },
    ],
  }));
  const ear = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - ears.get() * 0.27 }] }));
  const trunk = useAnimatedStyle(() => ({
    transform: [{ rotate: `${limb.get() * -24}deg` }, { translateY: limb.get() * -4 * unit }],
  }));
  const tail = useAnimatedStyle(() => ({ transform: [{ rotate: `${limb.get() * 16}deg` }] }));
  const flute = useAnimatedStyle(() => ({ transform: [{ rotate: `${limb.get() * -9}deg` }] }));
  const bless = useAnimatedStyle(() => ({
    transform: [{ translateY: hand.get() * -10 * unit }, { scale: 1 + hand.get() * 0.12 }],
  }));
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + glow.get() * 0.18 }] }));
  const blink = useAnimatedStyle(() => ({ transform: [{ scaleY: lids.get() }] }));
  const styleOf = {
    halo,
    earL: ear,
    earR: ear,
    bless,
    trunk,
    tail,
    eyes: blink,
    // A glass or a tray is held level, and hands together stay together.
    item: item || name !== 'krishna' ? undefined : flute,
  };
  const closed = moment === 'bless' || moment === 'rest';

  return (
    <Animated.View
      aria-hidden
      pointerEvents="none"
      style={[{ width, height: heightOf(width), transformOrigin: '50% 92%' }, whole]}
    >
      {poses[item ?? 'gift'].map(([part, xml], i) =>
        part === 'body' ? (
          <View key={i} style={StyleSheet.absoluteFill}>
            <Picture xml={xml} />
          </View>
        ) : (
          <Animated.View
            key={`${i}-${part === 'eyes' && closed}`}
            style={[
              StyleSheet.absoluteFill,
              { transformOrigin: originOf(pivots, part) },
              part === 'eyes' && closed ? undefined : styleOf[part],
            ]}
          >
            <Picture xml={part === 'eyes' && closed ? shut : xml} />
          </Animated.View>
        ),
      )}
    </Animated.View>
  );
}

function originOf(pivots: DeityPivots, part: Exclude<DeityPart, 'body'>): string {
  const [x, y] = pivots[part] ?? [120, 120];
  return `${((x - X) / W) * 100}% ${((y - Y) / H) * 100}%`;
}
