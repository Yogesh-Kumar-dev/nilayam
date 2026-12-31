import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, rooms } from '@/shared/theme/colors';

import { Text } from '../text';
import { Handle } from './handle';

const { walls, shades } = rooms.hall;
const WIDTH = 44;
const FRAME = 3;

type Props = { top: number; height: number; reachable?: boolean };

/**
 * The door back to the hall, in the same corner of every room. It keeps the hall's own
 * colour and is never open, because it leads out and the other doors don't.
 */
export const HallDoor = ({ top, height, reachable = true }: Props) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Hall"
    tabIndex={reachable ? 0 : -1}
    hitSlop={{ left: 6, right: 8, top: 6, bottom: 4 }}
    onPress={() => router.navigate('/')}
    className="absolute right-2 active:opacity-70"
    style={{ top, width: WIDTH, height }}
  >
    <View style={styles.frame} />
    <View style={styles.leaf}>
      <View style={styles.panel} />
      <Text
        maxFontSizeMultiplier={1.1}
        className="text-center font-bold text-foreground"
        style={[styles.name, { top: height * 0.34 }]}
      >
        Hall
      </Text>
      <View style={[styles.handle, { top: height * 0.62 }]}>
        <Handle width={10} />
      </View>
    </View>
  </Pressable>
);

const arch = (radius: number) => ({
  borderTopLeftRadius: radius,
  borderTopRightRadius: radius,
});
const styles = StyleSheet.create({
  frame: {
    ...StyleSheet.absoluteFill,
    ...arch(WIDTH / 2),
    backgroundColor: colors.foreground,
    opacity: 0.32,
  },
  leaf: {
    position: 'absolute',
    top: FRAME,
    right: FRAME,
    bottom: 0,
    left: FRAME,
    overflow: 'hidden',
    ...arch(WIDTH / 2 - FRAME),
    backgroundColor: shades[0],
  },
  panel: {
    position: 'absolute',
    top: 4,
    right: 4,
    bottom: 4,
    left: 4,
    ...arch(WIDTH / 2 - FRAME - 4),
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: walls[0],
  },
  name: { position: 'absolute', left: 0, right: 0, fontSize: 12, lineHeight: 16 },
  handle: { position: 'absolute', right: 3 },
});
