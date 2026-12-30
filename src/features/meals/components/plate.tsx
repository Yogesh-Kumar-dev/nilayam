import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { plateLayers } from '../art/plate';

type Props = {
  /** Usually one dish. Rice and roti together draw both. Empty for a curry alone. */
  dishIds: readonly string[];
  pairingIds?: readonly string[];
  size: number;
};

const NONE: readonly string[] = [];

/** Decorative: the dish name always sits next to it, so screen readers skip it. */
export const Plate = memo(function Plate({ dishIds, pairingIds = NONE, size }: Props) {
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Circle cx={100} cy={100} r={93} fill="#D3DCDD" />
        <Circle cx={100} cy={100} r={89} fill="#F1F5F5" />
        <Circle cx={100} cy={100} r={78} fill="#DFE7E7" />
        {plateLayers(dishIds, pairingIds).map(([path, fill], i) => (
          <Path key={i} d={path} fill={fill} />
        ))}
      </Svg>
    </View>
  );
});
