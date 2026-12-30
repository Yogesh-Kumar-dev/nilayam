import { G, Path, Rect } from 'react-native-svg';

import { useQuery } from '@/shared/db/use-query';
import { colors } from '@/shared/theme/colors';

import { getDoses } from '../medicines';

const MOST = 6;

/** A window for each dose today. They light up as doses are taken. */
export function TodayObject({ today }: { today: string }) {
  const doses = useQuery((d) => getDoses(d, today));
  const taken = doses.filter((d) => d.outcome === 'taken').length;
  // Past six they would be too thin to see, so they show the share taken.
  const count = doses.length === 0 ? 4 : Math.min(doses.length, MOST);
  const lit = doses.length <= MOST ? taken : Math.floor((taken / doses.length) * MOST);
  const step = count <= 4 ? 32 : 126 / count;
  const width = step - 6;
  const left = 195 - (count * step - 6) / 2;
  return (
    <G stroke={colors.foreground} strokeWidth={3}>
      {Array.from({ length: count }, (_, i) => (
        <Path
          key={i}
          d={`M${left + i * step} 158v-${54 - width / 2}a${width / 2} ${width / 2} 0 0 1 ${width} 0v${54 - width / 2}Z`}
          fill={i < lit ? colors.lit : colors.background}
        />
      ))}
    </G>
  );
}

export const IssuesObject = () => (
  <G>
    <Rect x={163} y={98} width={64} height={66} rx={7} fill={colors.background} />
    <Rect x={180} y={91} width={30} height={13} rx={5} fill={colors.foreground} />
    <Path
      d="M175 119h40M175 132h40M175 145h24"
      stroke={colors.foreground}
      strokeWidth={4}
      strokeLinecap="round"
    />
  </G>
);

export const MedicinesObject = () => (
  <G>
    {[
      { x: 134, label: '#E58A7B' },
      { x: 180, label: '#7FB6E6' },
      { x: 226, label: '#8CC7A1' },
    ].map(({ x, label }) => (
      <G key={x}>
        <Rect x={x + 5} y={104} width={20} height={10} rx={3} fill={colors.foreground} />
        <Rect x={x} y={112} width={30} height={38} rx={6} fill={colors.background} />
        <Rect x={x} y={124} width={30} height={14} fill={label} />
      </G>
    ))}
    <Rect x={122} y={150} width={146} height={8} rx={3} fill={colors.foreground} />
  </G>
);
