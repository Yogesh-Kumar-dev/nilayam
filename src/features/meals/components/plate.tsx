import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { plateLayers } from '../art/plate';
import { thaliParts } from '../art/thali';
import type { Cooked } from '../plan/fill';

type Props = {
  /** Usually one dish. Rice and roti together draw both. Empty for a curry alone. */
  dishIds: readonly string[];
  pairingIds?: readonly string[];
  /** What is cooked besides that. Each one gets its own bowl or small plate. */
  dishes?: readonly Cooked[];
  size: number;
};

const NONE: readonly string[] = [];

/** Decorative: the dish name always sits next to it, so screen readers skip it. */
export const Plate = memo(function Plate({ dishIds, pairingIds = NONE, dishes, size }: Props) {
  const parts = dishes
    ? thaliParts(dishIds, dishes, pairingIds)
    : [{ layers: plateLayers(dishIds, pairingIds), x: 0, y: 0, scale: 1 }];
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Circle cx={100} cy={100} r={93} fill="#D3DCDD" />
        <Circle cx={100} cy={100} r={89} fill="#F1F5F5" />
        <Circle cx={100} cy={100} r={78} fill="#DFE7E7" />
        {parts.map(({ layers, x, y, scale }, part) => (
          <G key={part} transform={`translate(${x} ${y}) scale(${scale})`}>
            {layers.map(([path, fill], i) => (
              <Path key={i} d={path} fill={fill} />
            ))}
          </G>
        ))}
      </Svg>
    </View>
  );
});
