import { Pressable, View } from 'react-native';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Section } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';

import type { CardKind, MealType } from '../constants';
import { mealKey, type Meal } from '../plan/fill';
import type { CardOption } from '../queries';
import { isTableMeal, joinNames, saveAnswer, type Eater, type Notes, type Table } from '../table';
import { EaterFace } from './eater-face';

type Props = {
  table: Table;
  meal: Meal;
  mealType: MealType;
  notes: Notes;
  /** What could go on the plate for someone who doesn't eat the curry. */
  offers: CardOption[];
  onOffer: (id: string) => void;
};

/** Who eats this meal. It reminds the cook and leaves the choice alone. */
export function AtTheTable({ table, meal, mealType, notes, offers, onOffer }: Props) {
  const db = useDb();
  const [kind, id] = mealKey(meal).split(':') as [CardKind, string];
  const allergies = notes.allergies.map((line) => (
    <Tile key={line} color={colors.caution} className="px-3.5 py-3">
      <Text className="font-semibold text-title text-alert">{line}</Text>
      <Text className="text-sub text-foreground">
        By how this is usually made. Check what goes in yours.
      </Text>
    </Tile>
  ));
  if (!isTableMeal(mealType)) return <>{allergies}</>;

  return (
    <>
      {allergies}
      <Section label="At the table" hint="Tap someone to change their answer.">
        <View>
          {table.eaters.map((eater) => {
            const view = table.viewOf(eater, { kind, id }, mealType);
            return (
              <EaterRow
                key={eater.id ?? 0}
                eater={eater}
                view={view}
                onChange={(eats) =>
                  eater.id !== null && saveAnswer(db, eater.id, { kind, id }, eats)
                }
              />
            );
          })}
        </View>
        {notes.notFor.length > 0 && offers.length > 0 && (
          <Tile className="gap-2.5 p-3.5">
            <Text className="text-body text-foreground">
              Something with the rice for {joinNames(notes.notFor)}, if you like
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {offers.map((o) => (
                <Button
                  key={o.id}
                  label={`Add ${o.name.toLowerCase()}`}
                  size="small"
                  onPress={() => onOffer(o.id)}
                />
              ))}
            </View>
          </Tile>
        )}
      </Section>
    </>
  );
}

type RowProps = {
  eater: Eater;
  view: ReturnType<Table['viewOf']>;
  onChange: (eats: boolean) => void;
};

function EaterRow({ eater, view, onChange }: RowProps) {
  const you = eater.id === null;
  const { them } = wordsFor(eater.person?.gender ?? null);
  const text =
    view === 'eats'
      ? you
        ? 'You like it'
        : 'Likes it'
      : view === null
        ? you
          ? 'Not picked yet'
          : 'Hasn’t said yet'
        : `Not for ${you ? 'you' : them}`;
  return (
    <Pressable
      accessibilityRole={you || view === 'cant' ? 'text' : 'button'}
      accessibilityLabel={`${eater.name}, ${text.toLowerCase()}`}
      disabled={you || view === 'cant'}
      onPress={() => onChange(view !== 'eats')}
      className="min-h-[50px] flex-row items-center gap-3 px-1 active:opacity-60"
    >
      <EaterFace eater={eater} size={34} />
      <Text className="flex-1 font-semibold text-title text-foreground">{eater.name}</Text>
      {view && <Icon name={view === 'eats' ? 'check' : 'close'} size={18} />}
      <Text className={`text-body ${view === 'eats' ? 'text-foreground' : 'text-muted'}`}>
        {text}
      </Text>
    </Pressable>
  );
}
