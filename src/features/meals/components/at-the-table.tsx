import { Pressable, View } from 'react-native';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Section } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import type { MealType } from '../constants';
import { shortReasons } from '../labels';
import { listBeside, type Names } from '../plan/describe';
import { dishesOf, type Cooked, type Meal } from '../plan/fill';
import type { CardOption } from '../queries';
import {
  isTableMeal,
  joinNames,
  saveAnswer,
  viewAt,
  type Eater,
  type Notes,
  type Table,
} from '../table';
import { EaterFace } from './eater-face';

type Props = {
  table: Table;
  meal: Meal;
  names: Names;
  mealType: MealType;
  notes: Notes;
  /** What could go on the plate for someone who doesn't eat the curry. */
  offers: CardOption[];
  onOffer: (id: string) => void;
};

/** Who eats this meal. It reminds the cook and leaves the choice alone. */
export function AtTheTable({ table, meal, names, mealType, notes, offers, onOffer }: Props) {
  const db = useDb();
  const dishes = dishesOf(meal);
  /** "Rice, curd", or why not. */
  const detailOf = (eater: Eater, { kind, id }: Cooked) => {
    const answer = eater.answers.get(`${kind}:${id}`);
    if (!answer || table.viewOf(eater, { kind, id }, mealType) === 'tiffin') return null;
    if (!answer.eats) return answer.reason && shortReasons[answer.reason];
    const sides = [...answer.sides].flatMap(
      (side) => names.dishes.get(side) ?? names.pairings.get(side) ?? [],
    );
    return sides.length > 0 ? listBeside(sides) : null;
  };
  const allergies = notes.allergies.map((line) => (
    <Tile key={line} color={colors.caution} className="px-3.5 py-3">
      <Text className="font-semibold text-title text-alert">{line}</Text>
    </Tile>
  ));
  if (!isTableMeal(mealType)) return <>{allergies}</>;

  return (
    <>
      {allergies}
      {dishes.map(({ kind, id }, i) => (
      <Section
        key={id}
        label={
          dishes.length > 1
            ? ((kind === 'curry' ? names.pairings : names.dishes).get(id)?.name ?? id)
            : 'At the table'
        }
        hint={i === 0 ? 'Tap someone to change their answer.' : undefined}
      >
        <View>
          {table.eaters.map((eater) => {
            const view = viewAt(table, eater, { kind, id }, mealType);
            return (
              <EaterRow
                key={eater.id ?? 0}
                eater={eater}
                view={view}
                detail={detailOf(eater, { kind, id })}
                onChange={(eats) =>
                  eater.id !== null && saveAnswer(db, eater.id, { kind, id }, eats)
                }
              />
            );
          })}
        </View>
        {i === dishes.length - 1 && notes.notFor.length > 0 && offers.length > 0 && (
          <Tile className="gap-2.5 p-3.5">
            <Text className="text-body text-foreground">
              Something with the rice for {joinNames(notes.notFor)}, if you like
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {offers.map((o) => (
                <Button
                  key={o.id}
                  label={`Add ${[o.name.toLowerCase(), o.other && `(${o.other.toLowerCase()})`].filter(Boolean).join(' ')}`}
                  size="small"
                  onPress={() => onOffer(o.id)}
                />
              ))}
            </View>
          </Tile>
        )}
      </Section>
      ))}
    </>
  );
}

type RowProps = {
  eater: Eater;
  view: ReturnType<Table['viewOf']>;
  detail: string | null;
  onChange: (eats: boolean) => void;
};

function EaterRow({ eater, view, detail, onChange }: RowProps) {
  const you = eater.id === null;
  // Yours are your picks, and the others come from what is known about them.
  const fixed = you || view === 'cant' || view === 'tiffin';
  const { them } = wordsFor(eater.person?.gender ?? null);
  const text =
    view === 'tiffin'
      ? you
        ? 'You have tiffin'
        : 'Has tiffin'
      : view === 'eats'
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
      accessibilityRole={fixed ? 'text' : 'button'}
      accessibilityLabel={`${eater.name}, ${[text, detail].filter(Boolean).join(', ').toLowerCase()}`}
      disabled={fixed}
      onPress={() => onChange(view !== 'eats')}
      className="min-h-[50px] flex-row items-center gap-3 px-1 active:opacity-60"
    >
      <EaterFace eater={eater} size={34} />
      <Lines title={eater.name} lines={[detail]} />
      {(view === 'eats' || view === 'not' || view === 'cant') && (
        <Icon name={view === 'eats' ? 'check' : 'close'} size={18} />
      )}
      <Text className={`text-body ${view === 'eats' ? 'text-foreground' : 'text-muted'}`}>
        {text}
      </Text>
    </Pressable>
  );
}
