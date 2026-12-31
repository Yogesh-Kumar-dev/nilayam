import { View } from 'react-native';

import { colors } from '@/shared/theme/colors';

type Props = {
  count: number;
  lit: number;
  width?: number;
  height?: number;
  gap?: number;
  /** The light's colour. White on a coloured wall. */
  light?: string;
  /** The outline of an unlit one. */
  dim?: string;
};

/** Progress as a row of windows that light up. Always next to words that say the same. */
export function Windows({
  count,
  lit,
  width = 14,
  height = 20,
  gap = 3,
  light = colors.lit,
  dim = colors.faint,
}: Props) {
  return (
    <View aria-hidden className="flex-row" style={{ gap }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width,
            height,
            borderWidth: 2,
            borderColor: i < lit ? colors.foreground : dim,
            borderTopLeftRadius: width / 2,
            borderTopRightRadius: width / 2,
            borderBottomLeftRadius: Math.min(4, width / 5),
            borderBottomRightRadius: Math.min(4, width / 5),
            backgroundColor: i < lit ? light : 'transparent',
          }}
        />
      ))}
    </View>
  );
}
