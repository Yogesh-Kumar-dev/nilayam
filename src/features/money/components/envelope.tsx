import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors, rooms } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

const WIDTH = 108;
const HEIGHT = 96;
const NOTES = ['#DDF0D6', '#BFE3B8'] as const;
const PAPERS = {
  fixed: rooms.money.walls[1],
  month: colors.lit,
  everyday: rooms.money.walls[2],
};
const line = { stroke: colors.foreground, strokeLinejoin: 'round' } as const;

type Props = {
  /** Written on the front, such as how much is in it. */
  label: string;
  of: keyof typeof PAPERS;
  /** Without notes in it. */
  empty?: boolean;
  width?: number;
};

/** An envelope of cash, kept aside for one thing. */
export function EnvelopeArt({ label, of, empty, width = WIDTH }: Props) {
  const scale = width / WIDTH;
  return (
    <View aria-hidden style={{ width, height: HEIGHT * scale }}>
      <Svg width={width} height={HEIGHT * scale} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {!empty && (
          <>
            <G transform="rotate(-5 50 40)">
              <Rect
                x={17}
                y={8}
                width={70}
                height={50}
                rx={4}
                fill={NOTES[0]}
                strokeWidth={2.5}
                {...line}
              />
            </G>
            <G transform="rotate(3 54 40)">
              <Rect
                x={20}
                y={13}
                width={70}
                height={50}
                rx={4}
                fill={NOTES[1]}
                strokeWidth={2.5}
                {...line}
              />
              <Circle cx={55} cy={27} r={9} fill={colors.background} strokeWidth={2} {...line} />
              <Path
                d="M51.5 23H58.5M51.5 26.5H58.5M52 23Q57.5 23 57 26.5Q56.5 29.5 52 29.5L57 33"
                fill="none"
                strokeWidth={1.5}
                strokeLinecap="round"
                {...line}
              />
            </G>
          </>
        )}
        <Path
          d="M6 36L40 50H68L102 36V86Q102 92 96 92H12Q6 92 6 86Z"
          fill={PAPERS[of]}
          strokeWidth={2.5}
          {...line}
        />
      </Svg>
      <View
        className="absolute items-center justify-center"
        style={{ left: 9 * scale, right: 9 * scale, top: 54 * scale, height: 34 * scale }}
      >
        <Text
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
          adjustsFontSizeToFit
          className="font-semibold text-title text-foreground"
        >
          {label}
        </Text>
      </View>
    </View>
  );
}
