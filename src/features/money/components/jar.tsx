import { View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { formatDay } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { colors, rooms } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

import type { Summary } from '../money';

const WIDTH = 210;
const HEIGHT = 242;
const TOP = 52;
const BOTTOM = 232;
const ROW = 11.5;
const GLASS =
  'M52 26V32Q14 38 14 66V212Q14 236 40 236H160Q186 236 186 212V66Q186 38 148 32V26Z';
const outline = { stroke: colors.foreground, strokeLinejoin: 'round' } as const;

/** Where the top of the money is for a share of the jar. */
const heightOf = (share: number) => BOTTOM - (BOTTOM - TOP) * share;

/** Coins up to a level. The last row stays until the money is really gone. */
function coinsTo(level: number) {
  if (level <= 0) return [];
  const rows = Math.max(1, Math.round((BOTTOM - heightOf(level)) / ROW));
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: row % 2 ? 5 : 6 }, (_, i) => ({
      x: (row % 2 ? 46 : 32) + i * 27,
      y: 224 - row * ROW,
      light: (i + row) % 3 === 0,
    })),
  ).flat();
}

/** Everyday money as coins in a jar. It gets emptier, and a line shows an even pace. */
export function Jar({ summary: { left, everyday } }: { summary: Summary }) {
  const { budget, spent, evenPace, ranOut } = everyday;
  const over = left < 0;
  const level = budget > 0 ? Math.min(1, Math.max(0, left / budget)) : 0;
  const pace = heightOf(evenPace);
  const low = evenPace < 0.55;
  return (
    <View className="flex-row gap-2" style={{ height: HEIGHT }}>
      <View aria-hidden style={{ width: WIDTH }}>
        <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <Path d={GLASS} fill={colors.background} />
          {coinsTo(level).map(({ x, y, light }) => (
            <Ellipse
              key={`${x}:${y}`}
              cx={x}
              cy={y}
              rx={15}
              ry={8.5}
              fill={light ? rooms.meals.walls[2] : colors.lit}
              stroke={colors.foreground}
              strokeWidth={1.6}
            />
          ))}
          <Path d={GLASS} fill="none" strokeWidth={3} {...outline} />
          <Rect
            x={42}
            y={6}
            width={116}
            height={20}
            rx={6}
            fill={rooms.money.shades[0]}
            strokeWidth={2.5}
            {...outline}
          />
          {!over && (
            <Path
              d={`M14 ${pace}H206`}
              stroke={colors.foreground}
              strokeWidth={2}
              strokeDasharray="5 5"
            />
          )}
        </Svg>
        {over && (
          <View
            className="absolute items-center rounded border-2 border-foreground px-3 py-1.5"
            style={{
              left: 38,
              width: 124,
              top: 140,
              backgroundColor: colors.over,
              transform: [{ rotate: '-5deg' }],
            }}
          >
            <Text maxFontSizeMultiplier={1.2} className="text-sub text-foreground">
              Over by
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              adjustsFontSizeToFit
              className="font-semibold text-body text-foreground"
            >
              {formatRupees(-left)}
            </Text>
          </View>
        )}
      </View>
      <View className="flex-1">
        {!over && (
          <Text
            maxFontSizeMultiplier={1.2}
            className="absolute text-sub text-muted"
            style={{ top: pace - 10 }}
          >
            Even pace
          </Text>
        )}
        {/* Out of the way of the line. */}
        <View className={`absolute gap-1.5 ${low && !over ? 'top-3' : 'bottom-0.5'}`}>
          {over && ranOut ? (
            <Fact label="Empty since" value={formatDay(ranOut)} />
          ) : (
            <Fact label="Started with" value={formatRupees(Math.max(0, budget))} />
          )}
          <Fact label="Spent" value={formatRupees(spent)} />
        </View>
      </View>
    </View>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text maxFontSizeMultiplier={1.2} className="text-sub text-muted">
      {label}
    </Text>
    <Text maxFontSizeMultiplier={1.2} className="font-semibold text-body text-foreground">
      {value}
    </Text>
  </View>
);
