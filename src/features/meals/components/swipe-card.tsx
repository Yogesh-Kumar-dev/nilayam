import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/shared/ui/text';

export type SwipeDirection = 'left' | 'right';
export type SwipeCardHandle = { swipe: (direction: SwipeDirection) => void };

/** How far to drag before letting go counts, as a share of the screen width. */
const COMMIT_DISTANCE = 0.28;
/** A quick flick counts even over a short distance. Points per second. */
const COMMIT_VELOCITY = 900;
const SPRING = { damping: 24, stiffness: 260, mass: 1 };

const OWN = { left: 'Never', right: 'Like' };

type Props = {
  ref?: Ref<SwipeCardHandle>;
  /** Only the front card can be swiped. */
  active: boolean;
  /** Where an undone card slides back in from. */
  enterFrom?: SwipeDirection;
  /** Shown while dragging. */
  labels?: Record<SwipeDirection, string>;
  onSwiped: (direction: SwipeDirection) => void;
  children: ReactNode;
};

export function SwipeCard({
  ref,
  active,
  enterFrom,
  labels = OWN,
  onSwiped,
  children,
}: Props) {
  const { width } = useWindowDimensions();
  const away = width * 1.3;
  const arch = (width - 32) / 2;
  const x = useSharedValue(enterFrom === 'left' ? -away : enterFrom === 'right' ? away : 0);
  const front = useSharedValue(active ? 1 : 0);
  const leaving = useRef(false);

  useEffect(() => {
    front.set(withTiming(active ? 1 : 0, { duration: 180 }));
  }, [active, front]);

  useEffect(() => {
    if (enterFrom) x.set(withSpring(0, SPRING));
  }, [enterFrom, x]);

  // The guard lives on the JS side, so a tap and a drag can't both count.
  const swipe = (direction: SwipeDirection) => {
    if (leaving.current || !active) return;
    leaving.current = true;
    x.set(
      withTiming(direction === 'right' ? away : -away, { duration: 220 }, () => {
        'worklet';
        scheduleOnRN(onSwiped, direction);
      }),
    );
  };

  useImperativeHandle(ref, () => ({ swipe }));

  const pan = usePanGesture({
    enabled: active,
    // Leaves taps on the choices, and vertical movement, alone.
    activeOffsetX: [-12, 12],
    failOffsetY: [-24, 24],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      const far = Math.abs(e.translationX) > width * COMMIT_DISTANCE;
      const flicked =
        Math.abs(e.velocityX) > COMMIT_VELOCITY && e.velocityX * e.translationX > 0;
      if (!e.canceled && (far || flicked)) {
        scheduleOnRN(swipe, e.translationX > 0 ? 'right' : 'left');
      } else {
        x.set(withSpring(0, SPRING));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: interpolate(front.get(), [0, 1], [-6, 0]) },
      { rotate: `${x.get() / 24}deg` },
      { scale: interpolate(front.get(), [0, 1], [0.94, 1]) },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [16, 90], [0, 1], 'clamp'),
  }));
  const neverStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-90, -16], [1, 0], 'clamp'),
  }));

  // NativeWind classes go on plain views: animated ones don't pick them up.
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        // The card behind can't be reached until it moves to the front.
        aria-hidden={!active}
        pointerEvents={active ? 'auto' : 'none'}
        style={[styles.card, cardStyle]}
      >
        {/* A doorway: its top is a half circle as wide as the card. */}
        <View
          className="flex-1 overflow-hidden bg-background"
          style={{ borderTopLeftRadius: arch, borderTopRightRadius: arch }}
        >
          {children}
        </View>
        <Animated.View aria-hidden pointerEvents="none" style={[styles.like, likeStyle]}>
          <View className="rounded-[13px] bg-foreground px-4 py-2">
            <Text className="font-semibold text-title text-background">{labels.right}</Text>
          </View>
        </Animated.View>
        <Animated.View aria-hidden pointerEvents="none" style={[styles.never, neverStyle]}>
          <View className="rounded-[13px] bg-foreground px-4 py-2">
            <Text className="font-semibold text-title text-background">{labels.left}</Text>
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    transformOrigin: 'bottom',
  },
  like: { position: 'absolute', top: 40, alignSelf: 'center' },
  never: { position: 'absolute', top: 40, alignSelf: 'center' },
});
