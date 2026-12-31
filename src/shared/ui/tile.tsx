import type { ReactNode } from 'react';
import { Pressable, View, type PressableProps } from 'react-native';

import { TileContext, useRoom } from '@/shared/theme/room';

import { Icon } from './icon';
import { Text } from './text';

type TileProps = {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
  /** Without the colour behind it. */
  plain?: boolean;
  /** Instead of the room's pale one, for the one that matters now. */
  color?: string;
} & Pick<PressableProps, 'accessibilityLabel' | 'accessibilityHint'>;

/** One thing in a list, on the room's pale colour. */
export function Tile({
  children,
  onPress,
  className = 'flex-row items-center gap-3 px-3.5 py-3',
  plain = false,
  color,
  ...a11y
}: TileProps) {
  const { tint } = useRoom();
  const style = plain ? undefined : { backgroundColor: color ?? tint };
  return (
    <TileContext value={!plain}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          {...a11y}
          onPress={onPress}
          style={style}
          className={`rounded-[18px] active:opacity-70 ${className}`}
        >
          {children}
        </Pressable>
      ) : (
        <View style={style} className={`rounded-[18px] ${className}`}>
          {children}
        </View>
      )}
    </TileContext>
  );
}

type LinesProps = {
  title: string;
  lines?: (string | null | undefined)[];
  /** A small line above the title, such as a time. */
  above?: string;
  alert?: boolean;
  quiet?: boolean;
};

/** A name with smaller lines around it. */
export function Lines({ title, lines = [], above, alert, quiet }: LinesProps) {
  return (
    <View className="flex-1">
      {above && (
        <Text className={`text-meta ${alert ? 'font-semibold text-alert' : 'text-muted'}`}>
          {above}
        </Text>
      )}
      <Text className={`font-semibold text-title ${quiet ? 'text-muted' : 'text-foreground'}`}>
        {title}
      </Text>
      {lines.map((line) =>
        line ? (
          <Text key={line} className="text-sub text-muted">
            {line}
          </Text>
        ) : null,
      )}
    </View>
  );
}

type RowProps = {
  title: string;
  lines?: (string | null | undefined)[];
  side?: string | null;
  quiet?: boolean;
  onPress: () => void;
};

/** A tile that opens something. */
export function Row({ title, lines, side, quiet, onPress }: RowProps) {
  return (
    <Tile onPress={onPress}>
      <Lines title={title} lines={lines} quiet={quiet} />
      {side && <Text className="text-sub text-muted">{side}</Text>}
    </Tile>
  );
}

export const GroupTitle = ({ label }: { label: string }) => (
  <Text
    accessibilityRole="header"
    className="mx-0.5 mt-1.5 font-semibold text-sub text-muted"
  >
    {label}
  </Text>
);

type LinkProps = { label: string; detail?: string; onPress: () => void };

/** A plain row that opens another screen. */
export function LinkRow({ label, detail, onPress }: LinkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-11 flex-row items-center px-1 active:opacity-60"
    >
      <Text
        className={`font-semibold text-title text-foreground ${detail ? 'max-w-[75%] shrink-0' : 'flex-1'}`}
      >
        {label}
      </Text>
      {detail && <Text className="shrink grow pl-3 text-right text-sub text-muted">{detail}</Text>}
      <Icon name="forward" size={20} />
    </Pressable>
  );
}
