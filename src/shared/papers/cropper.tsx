import { useState } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { areaOf, CLOSEST, coverOf, within, type Area, type View as CropView } from './crop';
import type { Whole } from './types';

/** The doorway a face is shown in, as tall as this for a width of 1. */
const TALL = 1.17;
const STEP = 1.4;

type Props = {
  photo: Whole;
  busy: boolean;
  problem: boolean;
  onCancel: () => void;
  /** How it was left the last time. */
  start?: CropView | null;
  onDone: (area: Area, view: CropView) => void;
};

/** Moves a photo behind a doorway, to choose who shows in it. */
export function Cropper({ photo, busy, problem, start, onCancel, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { accent } = useRoom();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const width = Math.max(0, Math.min(room.width - 48, (room.height - 40) / TALL, 340));
  const frame = { width, height: width * TALL };
  const cover = width > 0 ? coverOf(photo, frame) : 0;

  const x = useSharedValue(start?.x ?? 0);
  const y = useSharedValue(start?.y ?? 0);
  const scale = useSharedValue(start?.scale ?? 1);
  // Where they were when the fingers came down.
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const pinched = useSharedValue(1);

  const settle = () => {
    'worklet';
    const to = within({ x: x.get(), y: y.get(), scale: scale.get() }, photo, frame);
    x.set(withTiming(to.x));
    y.set(withTiming(to.y));
    scale.set(withTiming(to.scale));
  };
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      x.set(startX.get() + e.translationX);
      y.set(startY.get() + e.translationY);
    },
    onDeactivate: settle,
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      pinched.set(1);
    },
    onUpdate: (e) => {
      'worklet';
      const now = scale.get();
      const next = Math.min(CLOSEST, Math.max(0.8, (now * e.scale) / pinched.get()));
      const by = next / now;
      pinched.set(e.scale);
      // The drag carries on from here, or it would undo this.
      startX.set(startX.get() + x.get() * (by - 1));
      startY.set(startY.get() + y.get() * (by - 1));
      x.set(x.get() * by);
      y.set(y.get() * by);
      scale.set(next);
    },
    onDeactivate: settle,
  });
  const both = useSimultaneousGestures(pan, pinch);
  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  const zoom = (by: number) => {
    const now = { x: x.get(), y: y.get(), scale: scale.get() };
    const to = within({ x: now.x * by, y: now.y * by, scale: now.scale * by }, photo, frame);
    x.set(withTiming(to.x));
    y.set(withTiming(to.y));
    scale.set(withTiming(to.scale));
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: accent, paddingTop: insets.top }}>
        <View className="items-center px-6 pb-4 pt-5">
          <Text accessibilityRole="header" className="font-display text-heading text-foreground">
            Who should show?
          </Text>
          <Text className="text-center text-body text-foreground">
            Drag the photo, and pinch to come closer.
          </Text>
        </View>
        <GestureDetector gesture={both}>
          <View
            className="flex-1 items-center justify-center overflow-hidden bg-foreground"
            onLayout={(e) => setRoom(e.nativeEvent.layout)}
          >
            {width > 0 && (
              <>
                <Animated.View
                  style={[{ width: photo.width * cover, height: photo.height * cover }, moved]}
                >
                  <Image
                    accessibilityLabel="Your photo"
                    source={{ uri: photo.uri }}
                    resizeMode="stretch"
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
                <Doorway room={room} frame={frame} />
              </>
            )}
          </View>
        </GestureDetector>
        <View
          className="gap-2.5 bg-background px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom + 8, 20) }}
        >
          {problem && (
            <Text
              accessibilityLiveRegion="assertive"
              className="text-center font-semibold text-sub text-alert"
            >
              That didn’t work. Try again, or pick another photo.
            </Text>
          )}
          <View className="flex-row gap-2.5">
            <Button label="Further" className="flex-1" onPress={() => zoom(1 / STEP)} />
            <Button label="Closer" className="flex-1" onPress={() => zoom(STEP)} />
          </View>
          <Button
            label="Use this part"
            main
            disabled={busy || width === 0}
            onPress={() => {
              const view = within({ x: x.get(), y: y.get(), scale: scale.get() }, photo, frame);
              onDone(areaOf(view, photo, frame), view);
            }}
          />
          <Button label="Cancel" disabled={busy} onPress={onCancel} />
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

type Size = { width: number; height: number };

/** Darkens everything that won't show. */
function Doorway({ room, frame }: { room: Size; frame: Size }) {
  const left = (room.width - frame.width) / 2;
  const top = (room.height - frame.height) / 2;
  const r = frame.width / 2;
  const c = frame.width * 0.105;
  const arch = `M${left} ${top + r}a${r} ${r} 0 0 1 ${frame.width} 0v${frame.height - r - c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - frame.width}a${c} ${c} 0 0 1 ${-c} ${-c}Z`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={room.width} height={room.height}>
        <Path
          d={`M0 0h${room.width}v${room.height}h${-room.width}Z${arch}`}
          fill={colors.scrim}
          fillRule="evenodd"
        />
        <Path d={arch} fill="none" stroke={colors.background} strokeWidth={3} />
      </Svg>
    </View>
  );
}
