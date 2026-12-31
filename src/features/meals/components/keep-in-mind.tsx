import { colors } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';

import { avoidLines, type Table } from '../table';

/**
 * What someone at home can't have, on every meal alike. The app doesn't know what goes
 * into a dish, so the cook checks.
 */
export function KeepInMind({ table }: { table: Table }) {
  const lines = avoidLines(table);
  if (lines.length === 0) return null;
  return (
    <Tile color={colors.caution} className="px-3.5 py-3">
      {lines.map((line) => (
        <Text key={line} className="font-semibold text-body text-foreground">
          {line}
        </Text>
      ))}
      <Text className="text-sub text-foreground">Check what goes into the dish.</Text>
    </Tile>
  );
}
