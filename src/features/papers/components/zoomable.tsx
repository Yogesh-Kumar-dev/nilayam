import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { toImage } from '@/shared/papers/types';

const MOST = 5;

/** A page to pinch closer and drag around. */
export function Zoomable({ data, label }: { data: string; label: string }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scale = useSharedValue(1);
  const from = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const settle = () => {
    'worklet';
    const s = Math.min(MOST, Math.max(1, scale.get()));
    // Not so far that the page leaves the screen.
    const farX = (size.width * (s - 1)) / 2;
    const farY = (size.height * (s - 1)) / 2;
    scale.set(withTiming(s));
    x.set(withTiming(Math.min(farX, Math.max(-farX, x.get()))));
    y.set(withTiming(Math.min(farY, Math.max(-farY, y.get()))));
  };
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      from.set(scale.get());
    },
    onUpdate: (e) => {
      'worklet';
      scale.set(from.get() * e.scale);
    },
    onDeactivate: settle,
  });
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
  const both = useSimultaneousGestures(pinch, pan);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <View className="flex-1 overflow-hidden" onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <GestureDetector gesture={both}>
        <Animated.View style={[StyleSheet.absoluteFill, style]}>
          <Image
            accessibilityLabel={label}
            source={toImage(data)}
            resizeMode="contain"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
