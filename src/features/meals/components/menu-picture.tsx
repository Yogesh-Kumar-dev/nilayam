import type { ComponentRef, Ref } from 'react';
import { View, type TextProps } from 'react-native';

import { formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';

import { describeOff } from '../labels';
import { describeMeal, type Names } from '../plan/describe';
import type { PlannedPlace } from '../plan/plans';
import { MealPlate } from './meal-plate';
import { OffPlate } from './off-plate';

type Props = {
  ref: Ref<ComponentRef<typeof View>>;
  day: string;
  today: boolean;
  /** Whose home it is. */
  home: string;
  meals: readonly PlannedPlace[];
  names: Names;
};

/** The same size on every phone, whatever its text size. It is read on someone else's. */
const Say = (props: TextProps) => <Text allowFontScaling={false} {...props} />;

/**
 * A day's meals as a picture to send. It goes to a group, where anyone can see it, so it
 * never has allergies, who doesn't eat what, or that someone is fasting.
 */
export function MenuPicture({ ref, day, today, home, meals, names }: Props) {
  const { accent } = useRoom();
  const weekday = WEEKDAYS[weekdayOf(day)];
  return (
    <View ref={ref} collapsable={false} className="bg-background">
      <View
        className="flex-row items-end justify-between gap-3 px-4 pb-3 pt-4"
        style={{ backgroundColor: accent }}
      >
        {/* Tomorrow's are read tomorrow too, so they go by the day's name. */}
        <Say className="shrink font-display text-heading text-foreground">
          {today ? 'Today’s meals' : `${weekday}’s meals`}
        </Say>
        <View className="items-end">
          {today && <Say className="text-sub text-foreground">{weekday}</Say>}
          <Say className="text-sub text-foreground">{formatDay(day)}</Say>
        </View>
      </View>
      <View className="gap-2.5 px-3 pb-3 pt-3">
        {meals.map((place) => (
          <MenuRow key={place.slotId} place={place} names={names} />
        ))}
        <Say className="pr-1 text-right font-semibold text-fine text-muted">{home}</Say>
      </View>
    </View>
  );
}

const PLATE = 96;

function MenuRow({ place, names }: { place: PlannedPlace; names: Names }) {
  const { tint } = useRoom();
  const { meal, off, slot, sameAsLunch } = place;
  const text = meal && !sameAsLunch ? describeMeal(meal, names) : null;
  const instead = off ? describeOff(off) : null;
  return (
    <View
      className="flex-row items-center gap-3 rounded-r-3xl py-2 pl-2 pr-3"
      style={{ backgroundColor: tint, borderTopLeftRadius: 60, borderBottomLeftRadius: 60 }}
    >
      {meal ? <MealPlate meal={meal} size={PLATE} upTo={124} /> : <OffPlate size={PLATE} />}
      <View className="flex-1">
        <Say className="font-semibold text-meta text-muted">{slot.name}</Say>
        <Say className="font-display text-heading text-foreground">
          {text?.title ?? instead?.title ?? 'Same as lunch'}
        </Say>
        {text?.other ? (
          <Say className="font-semibold text-body text-foreground">{text.other}</Say>
        ) : null}
        {text ? <Say className="text-meta text-muted">{text.detail}</Say> : null}
        {instead?.detail && off !== 'fasting' ? (
          <Say className="text-meta text-muted">{instead.detail}</Say>
        ) : null}
      </View>
    </View>
  );
}
