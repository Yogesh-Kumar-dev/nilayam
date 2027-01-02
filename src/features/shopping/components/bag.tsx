import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const CLOTH = '#6FAE4A';

/** The cloth bag, with what is in it showing at the top. Decorative: words beside it say how many. */
export const Bag = ({ count, width }: { count: number; width: number }) => (
  <Svg aria-hidden width={width} height={(width * 180) / 168} viewBox="0 0 168 180">
    <G stroke={colors.foreground} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round">
      <Path d="M54 66C54 8 114 8 114 66" fill="none" strokeWidth={7} />
      {count > 0 && <Path d="M40 72 34 34Q52 22 58 40L62 72Z" fill={colors.background} />}
      {count > 1 && <Circle cx={80} cy={58} r={16} fill="#E0685F" />}
      {count > 2 && (
        <G>
          <Path d="M100 72V40h22v32Z" fill="#9CC5EC" />
          <Path d="M105 40v-9h12v9" fill={colors.background} />
        </G>
      )}
      <Path d="M18 68H150L140 174H28Z" fill={CLOTH} />
      <Path d="M22 92H146" fill="none" />
      <Path d="M54 66v26M114 66v26" fill="none" strokeWidth={7} />
    </G>
    <SvgText
      x={84}
      y={148}
      textAnchor="middle"
      fontFamily="BricolageGrotesque_700Bold"
      fontSize={44}
      fill={colors.foreground}
    >
      {count}
    </SvgText>
  </Svg>
);
