import type { ComponentRef, Ref } from 'react';
import { View, type TextProps } from 'react-native';

import { formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { rooms } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

import { countThings, titleOf, type Item, type Note } from '../notes';
import { Line, Paper } from './paper';

type Props = {
  ref: Ref<ComponentRef<typeof View>>;
  note: Note;
  items: readonly Item[];
  today: string;
  /** Whose home it is. */
  home: string;
};

/** The same size on every phone, whatever its text size. It is read on someone else's. */
const Say = (props: TextProps) => <Text allowFontScaling={false} {...props} />;

/** The note as a picture to send, on the same paper as in the app. */
export const NotePicture = ({ ref, note, items, today, home }: Props) => (
  <View
    ref={ref}
    collapsable={false}
    className="p-4"
    style={{ backgroundColor: rooms.household.walls[2] }}
  >
    <Paper>
      <View className="flex-row items-end justify-between gap-3 px-4 pb-2.5 pt-3">
        <View className="shrink">
          <Say className="font-display text-heading text-foreground">{titleOf(note)}</Say>
          <Say className="text-meta text-muted">{countThings(items.length)}</Say>
        </View>
        <Say className="text-right text-meta text-muted">
          {WEEKDAYS[weekdayOf(today)]}
          {'\n'}
          {formatDay(today)}
        </Say>
      </View>
      {items.map((i) => (
        <Line key={i.id}>
          <Say className="flex-1 px-4 py-2 font-semibold text-[19px] leading-[26px] text-foreground">
            {i.name}
          </Say>
        </Line>
      ))}
      <Line>
        <Say className="flex-1 px-4 text-right font-semibold text-fine text-muted">{home}</Say>
      </Line>
    </Paper>
  </View>
);
