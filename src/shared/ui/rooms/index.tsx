import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { rooms, type RoomName } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';

import { GRID, SLIM_HEIGHT, WALK, type Side } from './geometry';
import { Scene } from './scene';
import { SettingsButton } from './settings-button';
import { SlimDoors } from './slim-doors';

type Props<T extends string> = {
  room: RoomName;
  title: string;
  /** `object` hangs on that room's back wall. Draw it around x 195, y 90 to 165. */
  tabs: readonly {
    key: T;
    label: string;
    object: ReactNode;
    /** Which of the room's walls is its own, when some doors can be missing. */
    wall?: number;
  }[];
  value: T;
  onChange: (tab: T) => void;
  /** Sheets and the like, which stay whichever room is open. */
  extra?: ReactNode;
  children: ReactNode;
};

/**
 * A module. Each part is a room: at the top you stand inside it, and its
 * doors lead to the others. Scrolling swaps the room for a slim row of doors.
 */
export function RoomsScreen<T extends string>({ room, title, tabs, value, onChange, extra, children }: Props<T>) {
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [slim, setSlim] = useState(false);
  const [viewport, setViewport] = useState(0);
  const [leaving, setLeaving] = useState<{ index: number; side: Side } | null>(null);
  const time = useSharedValue<number>(WALK.total);

  const scale = Math.min(width / GRID.width, 1.25);
  const height = GRID.height * scale + top;
  // Once this much has scrolled, the slim doors sit exactly above the content.
  const past = height - SLIM_HEIGHT - top;
  const names = tabs.map((t) => t.label);
  const { walls, shades, ...rest } = rooms[room];
  const colors = {
    ...rest,
    walls: tabs.map((t, i) => walls[t.wall ?? i]),
    shades: tabs.map((t, i) => shades[t.wall ?? i]),
  };
  const index = tabs.findIndex((t) => t.key === value);

  const walk = (to: number, side: Side) => {
    if (!still) {
      time.set(0);
      time.set(
        withTiming(WALK.total, { duration: WALK.total, easing: Easing.linear }, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(setLeaving, null);
        }),
      );
      setLeaving({ index, side });
    }
    onChange(tabs[to].key);
  };
  const switchTo = (to: number) => {
    if (to === index) return;
    scroller.current?.scrollTo({ y: past, animated: false });
    onChange(tabs[to].key);
  };

  const scene = { module: title, names, width, scale, top, time, onEnter: walk };
  return (
    <RoomContext value={colors}>
      <View className="flex-1 bg-background">
        <ScrollView
          ref={scroller}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
          onScroll={(e) => setSlim(e.nativeEvent.contentOffset.y > past - 7)}
        >
          <View
            accessibilityRole="tablist"
            accessibilityLabel={title}
            className="overflow-hidden bg-background"
            style={{ height }}
          >
            <Scene
              key={tabs[index].key}
              {...scene}
              index={index}
              object={tabs[index].object}
              entering={leaving !== null}
            />
            {leaving && leaving.index !== index && (
              <Scene
                key={tabs[leaving.index].key}
                {...scene}
                index={leaving.index}
                object={tabs[leaving.index].object}
                leaving={leaving.side}
              />
            )}
            <SettingsButton top={top + 8} />
          </View>
          {/* Tall enough that a short room can still sit under the slim doors. */}
          <Arrive key={value} minHeight={viewport - SLIM_HEIGHT - top}>
            {children}
          </Arrive>
        </ScrollView>
        <SlimDoors
          module={title}
          names={names}
          index={index}
          width={width}
          top={top}
          shown={slim}
          onEnter={switchTo}
        />
        {extra}
      </View>
    </RoomContext>
  );
}

/** What is in the room settles into place as you walk in. */
function Arrive({ minHeight, children }: { minHeight: number; children: ReactNode }) {
  const shown = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    shown.set(withTiming(1, { duration: still ? 0 : 450, easing: Easing.out(Easing.quad) }));
  }, [shown, still]);
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * 14 }, { scale: 0.94 + shown.get() * 0.06 }],
  }));
  return (
    <Animated.View style={[styles.arrive, { minHeight }, style]}>
      <View className="gap-2.5 px-4 pb-6 pt-3.5">{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ arrive: { transformOrigin: 'top' } });
