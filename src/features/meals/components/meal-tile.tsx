import { router } from 'expo-router';
import { View } from 'react-native';

import { formatTime } from '@/shared/lib/dates';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { describeOff } from '../labels';
import { describeMeal, type Names } from '../plan/describe';
import type { PlannedPlace } from '../plan/plans';
import type { Notes } from '../table';
import { MealNotes } from './meal-notes';
import { MealPlate } from './meal-plate';
import { OffPlate } from './off-plate';

type MealTileProps = {
  place: PlannedPlace;
  week: string;
  past: boolean;
  names: Names;
  notes: Notes | null;
  hasPicks: boolean;
};

export function MealTile({ place, week, past, names, notes, hasPicks }: MealTileProps) {
  const { meal, off, slot, weekday, sameAsLunch } = place;
  const instead = off ? describeOff(off, past) : null;
  const text = instead
    ? {
        title: instead.title,
        other: '',
        detail: [slot.name, instead.detail?.toLowerCase()].filter(Boolean).join(', '),
      }
    : meal
      ? { ...describeMeal(meal, names), ...(sameAsLunch && { detail: 'Same as lunch' }) }
      : null;
  const unpicked = !text && !hasPicks;
  const time = formatTime(slot.minuteOfDay);
  const said = [
    notes?.eats && `For ${notes.eats}`,
    ...(notes?.others ?? []),
    ...(notes?.allergies ?? []),
  ].filter(Boolean);
  const open = () =>
    router.push({
      pathname: '/edit-meal',
      params: { week, day: String(weekday), slot: slot.id },
    });

  return (
    <Tile
      accessibilityLabel={`${slot.name}, ${time}, ${text ? `${[text.title, text.other, text.detail].filter(Boolean).join(', ')}` : 'nothing planned'}${said.map((s) => `. ${s}`).join('')}`}
      accessibilityHint="Changes this meal"
      onPress={open}
      className="gap-1.5 py-2 pl-2.5 pr-3.5"
    >
      <View className="flex-row items-center gap-3">
        {meal ? (
          <MealPlate meal={meal} size={54} upTo={84} />
        ) : off ? (
          <OffPlate size={54} />
        ) : (
          <View className="h-[54px] w-[54px] rounded-full border-2 border-dashed border-faint" />
        )}
        <Lines
          title={text?.title ?? slot.name}
          quiet={Boolean(off)}
          lines={[
            text?.other,
            text?.detail ??
              (past
                ? 'Tap to add what you had'
                : unpicked
                  ? 'No dishes picked yet'
                  : 'Tap to choose'),
          ]}
        />
        <Text className="text-sub text-muted">{time}</Text>
      </View>
      {notes && <MealNotes notes={notes} />}
    </Tile>
  );
}
