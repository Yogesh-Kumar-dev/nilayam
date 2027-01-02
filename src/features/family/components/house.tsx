import { router } from 'expo-router';
import { Image, Pressable, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDecay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { toImage } from '@/shared/papers/types';
import { colors, rooms } from '@/shared/theme/colors';
import { IconButton } from '@/shared/ui/icon-button';
import { Lamp } from '@/shared/ui/lamp';
import { Text } from '@/shared/ui/text';

import { closest, drawHouse, HOUSE, type House as Plan } from '../house';
import type { Kin } from '../kin';
import { bracketOf, type Person } from '../people';
import {
  dropOf,
  facesOf,
  pathOf,
  project,
  standAt,
  standFor,
  type Face,
  type Stand,
} from '../perspective';

export type Shown = Pick<
  Person,
  'id' | 'name' | 'calls' | 'relation' | 'photo' | 'passed' | 'family'
>;

/** The air on both sides, where the house's own sides come into view. */
const AIR = 44;
const LABEL_SCALE = 1.1;
const SKY = '#EAF3F8';
const GRASS = '#CFE0A8';
const GLOW = '#FFE08A';
const CREAM = '#FFF6E3';
const WALLPAPER = [rooms.health.tint, rooms.money.tint, rooms.meals.tint, rooms.people.tint];
const PAINT = {
  ceiling: '#F3E6D2',
  floor: '#D9B17C',
  wall: '#E9D5E2',
  front: '#FFF8E8',
  outside: rooms.people.shades[0],
  roof: rooms.people.accent,
  slope: '#B582A7',
  door: '#B5673F',
};
const { width: WINDOW, height: PANE } = HOUSE.window;
/** From the top of a window to the name under it. */
const ABOVE = PANE + 3;

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Eye = SharedValue<{ turn: number; shift: number }>;

const bracketFor = (p: Shown) => {
  const bracket = bracketOf(p);
  return bracket.toLowerCase() === p.name.toLowerCase() ? null : bracket;
};

type Props = {
  name: string;
  people: readonly Shown[];
  kin: Kin;
  you: number;
  chosen: number | null;
  onChoose: (id: number) => void;
};

/** The family's house with its front open, to look into from the left or the right. */
export function House({ name, people, kin, you, chosen, onChoose }: Props) {
  const { width: view, fontScale } = useWindowDimensions();
  const plan = drawHouse(
    kin,
    you,
    people.map((p) => ({ id: p.id, name: p.name, bracket: bracketFor(p) })),
    view - AIR,
    Math.min(Math.max(fontScale, 1), LABEL_SCALE),
  );
  const stand = standFor(plan, view);
  const wider = plan.width / 2 - view / 2;
  // A finger moves the near side of the house with it.
  const reach = Math.max(90, wider);
  const yours = plan.people.find((p) => p.id === you)?.x ?? 0;
  const start = wider > 0 ? Math.min(1, Math.max(-1, -yours / reach)) : -0.8;

  const look = useSharedValue(start);
  const from = useSharedValue(0);
  const dragged = useSharedValue(false);
  const eye = useDerivedValue(() => standAt(stand, look.get()));
  const pan = usePanGesture({
    // Leaves taps and scrolling alone.
    activeOffsetX: [-10, 10],
    failOffsetY: [-16, 16],
    onActivate: () => {
      'worklet';
      dragged.set(true);
      from.set(look.get());
    },
    onUpdate: (e) => {
      'worklet';
      look.set(Math.min(1, Math.max(-1, from.get() + e.translationX / reach)));
    },
    onDeactivate: (e) => {
      'worklet';
      look.set(withDecay({ velocity: e.velocityX / reach, clamp: [-1, 1] }));
    },
  });
  const walk = (way: 1 | -1) => {
    const step = wider > 0 ? Math.min(1, (view * 0.6) / reach) : 0.8;
    look.set(withTiming(Math.min(1, Math.max(-1, look.get() + way * step)), { duration: 350 }));
  };

  const near = chosen === null ? null : closest(kin, chosen);
  const close = new Set(near ? [...near.parents, ...near.children] : []);
  const faces = facesOf(plan, {
    ...PAINT,
    room: (i) => {
      const { ids, floor } = plan.rooms[i];
      if (ids.some((id) => close.has(id))) return GLOW;
      return ids.length === 0 ? rooms.people.tint : WALLPAPER[(i + floor) % WALLPAPER.length];
    },
  });
  const height = plan.height + dropOf(plan, view) + 14;

  return (
    <View className="grow" style={{ backgroundColor: SKY }}>
      <View
        aria-hidden
        className="absolute bottom-0 left-0 right-0"
        style={{ top: plan.height - 56, backgroundColor: GRASS }}
      />
      <GestureDetector gesture={pan}>
        <View className="overflow-hidden" style={{ width: view, height }}>
          <Svg aria-hidden width={view} height={height} pointerEvents="none">
            {faces.map((face, i) => (
              <Piece key={i} face={face} stand={stand} eye={eye} />
            ))}
          </Svg>
          <Sign name={name} plan={plan} stand={stand} eye={eye} />
          {plan.people.map((place) => {
            const person = people.find((p) => p.id === place.id);
            return person ? (
              <Resident
                key={place.id}
                person={person}
                place={place}
                base={plan.floors[place.floor].base}
                stand={stand}
                eye={eye}
                on={place.id === chosen}
                onPressIn={() => dragged.set(false)}
                onPress={() => {
                  // Letting go after a drag isn't a tap.
                  if (!dragged.get()) onChoose(place.id);
                }}
              />
            ) : null;
          })}
        </View>
      </GestureDetector>
      <Text className="px-6 pb-3.5 text-center text-meta text-foreground">
        {people.length > 1
          ? 'Drag to look around. Tap someone to light up their parents and children.'
          : 'Drag to look around.'}
      </Text>
      {/* In the sky beside the roof, for whoever can't drag. */}
      <View className="absolute left-3 top-3">
        <IconButton icon="back" label="Look from the left" onPress={() => walk(1)} />
      </View>
      <View className="absolute right-3 top-3">
        <IconButton icon="forward" label="Look from the right" onPress={() => walk(-1)} />
      </View>
    </View>
  );
}

function Piece({ face, stand, eye }: { face: Face; stand: Stand; eye: Eye }) {
  const animatedProps = useAnimatedProps(() => {
    const { turn, shift } = eye.get();
    return { d: pathOf(stand, turn, shift, face) };
  });
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      fill={face.fill}
      stroke={colors.foreground}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

function Sign({ name, plan, stand, eye }: { name: string; plan: Plan; stand: Stand; eye: Eye }) {
  const wide = Math.min(plan.width * 0.62, 260);
  const style = useAnimatedStyle(() => {
    const { turn, shift } = eye.get();
    const [x, y] = project(stand, turn, shift, [0, HOUSE.roof, 10]);
    return { transform: [{ translateX: x - wide / 2 }, { translateY: y }] };
  });
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[{ position: 'absolute', left: 0, bottom: '100%', width: wide }, style]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name ? `Family name, ${name}` : 'Give the family a name'}
        onPress={() => router.push('/family-name')}
        hitSlop={10}
        className="mb-2 self-center rounded-md border-2 border-foreground bg-background px-2.5 active:opacity-70"
      >
        <Text
          maxFontSizeMultiplier={1}
          className={`text-center text-foreground ${name ? `font-display ${name.length > 18 ? 'text-sub' : 'text-title'}` : 'font-medium text-meta'}`}
        >
          {name || 'Add a family name'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

type ResidentProps = {
  person: Shown;
  place: Plan['people'][number];
  base: number;
  stand: Stand;
  eye: Eye;
  on: boolean;
  onPressIn: () => void;
  onPress: () => void;
};

/** Someone at their window, a step back from the edge that has their name. */
function Resident({ person, place, base, stand, eye, on, onPressIn, onPress }: ResidentProps) {
  const { name, photo, passed } = person;
  const { x, width } = place;
  const bracket = bracketFor(person);
  const whole = useAnimatedStyle(() => {
    const { turn, shift } = eye.get();
    const [left, top] = project(stand, turn, shift, [x, base + 2, 0]);
    return { transform: [{ translateX: left - width / 2 }, { translateY: top - ABOVE }] };
  });
  const pane = useAnimatedStyle(() => {
    const { turn, shift } = eye.get();
    const [left, top] = project(stand, turn, shift, [x, base + 2, 0]);
    const [far, foot, size] = project(stand, turn, shift, [x, base - 1, -34]);
    return {
      transform: [
        { translateX: far - left },
        { translateY: foot - top + ABOVE - PANE },
        { scale: size },
      ],
    };
  });
  const words = useAnimatedStyle(() => {
    const { turn, shift } = eye.get();
    const size = project(stand, turn, shift, [x, base, 0])[2];
    return { transform: [{ scaleX: Math.min(1, size * Math.cos(turn)) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width }, whole]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={bracket ? `${name}, ${bracket}` : name}
        accessibilityState={{ selected: on }}
        onPressIn={onPressIn}
        onPress={onPress}
        className="items-center active:opacity-70"
      >
        <Animated.View style={[{ transformOrigin: '50% 100%' }, pane]}>
          <View
            className="items-center justify-center overflow-hidden border-foreground"
            style={{
              width: WINDOW,
              height: PANE,
              borderWidth: on ? 4 : 3,
              borderTopLeftRadius: WINDOW / 2,
              borderTopRightRadius: WINDOW / 2,
              borderBottomLeftRadius: 6,
              borderBottomRightRadius: 6,
              backgroundColor: on ? colors.lit : passed ? CREAM : colors.background,
            }}
          >
            {photo ? (
              <Image
                source={toImage(photo)}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
              />
            ) : passed ? (
              <Lamp on size={30} />
            ) : (
              <Text maxFontSizeMultiplier={1} className="font-display text-heading text-foreground">
                {[...name][0]?.toUpperCase()}
              </Text>
            )}
          </View>
        </Animated.View>
        <Animated.View style={[{ width, marginTop: ABOVE - PANE }, words]}>
          <Text
            maxFontSizeMultiplier={LABEL_SCALE}
            className="text-center font-semibold text-fine text-foreground"
          >
            {name}
          </Text>
          {bracket && (
            <Text
              maxFontSizeMultiplier={LABEL_SCALE}
              className="text-center text-[12px] leading-[15px] text-muted"
            >
              {bracket}
            </Text>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
