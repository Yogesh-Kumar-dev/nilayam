import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet, setDiet } from '@/shared/profile/diet';
import { colors } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';
import { Pill } from '@/shared/ui/pill';

import { CardPlate } from '../components/meal-row';
import { Plate } from '../components/plate';
import { DIETS, MEAL_TYPES, type MealType } from '../constants';
import { dietLabels, mealLabels } from '../labels';
import { getNevers, getPicks, PICKS_FOR_A_WEEK } from '../preferences';
import type { MealCard } from '../queries';

const covers: Record<MealType, { about: string; dishIds: string[]; pairingIds: string[] }> = {
  breakfast: {
    about: 'Tiffins and chutneys',
    dishIds: ['masala-dosa'],
    pairingIds: ['sambar', 'coconut-chutney'],
  },
  lunch: { about: 'Curries, rice dishes', dishIds: ['rice', 'roti'], pairingIds: ['dal-tadka'] },
  snack: { about: 'Something small', dishIds: ['samosa'], pairingIds: ['mint-chutney'] },
  dinner: { about: 'Curries, rice dishes', dishIds: ['roti'], pairingIds: ['palak-paneer'] },
};

export function PickMealsScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { diet, picks, neverCount } = useQuery((d) => {
    const current = getDiet(d);
    return { diet: current, picks: getPicks(d, current), neverCount: getNevers(d).length };
  });

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}
    >
      <View className="px-4 pb-4 pt-5">
        <Text accessibilityRole="header" className="text-heading font-semibold text-foreground">
          What do you like to eat?
        </Text>
        <Text className="text-body text-muted">
          Pick {PICKS_FOR_A_WEEK} for each meal to avoid repeats.
        </Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="I eat" className="mt-4 flex-row gap-2">
          {DIETS.map((d) => (
            <Pill
              key={d}
              label={dietLabels[d]}
              size="small"
              filled={d === diet}
              accessibilityRole="radio"
              accessibilityState={{ checked: d === diet }}
              onPress={() => setDiet(db, d)}
            />
          ))}
        </View>
      </View>

      {MEAL_TYPES.map((meal) => (
        <MealSection key={meal} meal={meal} picks={picks[meal]} />
      ))}

      <LinkRow
        label="Dishes you never want"
        detail={String(neverCount)}
        onPress={() => router.push('/never')}
      />
      <LinkRow label="Browse all dishes" onPress={() => router.push('/dishes')} last />
    </ScrollView>
  );
}

function MealSection({ meal, picks }: { meal: MealType; picks: MealCard[] }) {
  const { about, dishIds, pairingIds } = covers[meal];
  const count = picks.length;
  return (
    <View className="flex-row gap-3 border-t border-line p-4">
      <Plate dishIds={dishIds} pairingIds={pairingIds} size={52} />
      <View className="flex-1">
        <Text className="text-body font-semibold text-foreground">{mealLabels[meal]}</Text>
        <Text className="text-body text-foreground">{about}</Text>
        {count === 0 ? (
          <Text className="mt-2 text-body leading-[26px] text-muted">Nothing picked yet</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`See your ${count} ${mealLabels[meal].toLowerCase()} picks`}
            hitSlop={9}
            onPress={() => router.push({ pathname: '/picks/[meal]', params: { meal } })}
            className="mt-2 flex-row items-center self-start active:opacity-60"
          >
            {picks.slice(0, 3).map((card) => (
              <View
                key={`${card.kind}:${card.id}`}
                className="-mr-2 rounded-full border-2 border-background"
              >
                <CardPlate card={card} size={26} />
              </View>
            ))}
            <Text className="ml-4 text-body text-muted">
              {count >= PICKS_FOR_A_WEEK ? `${count} picked` : `${count} of ${PICKS_FOR_A_WEEK} picked`}
            </Text>
          </Pressable>
        )}
      </View>
      <Pill
        label={count === 0 ? 'Start' : count >= PICKS_FOR_A_WEEK ? 'Add more' : 'Continue'}
        accessibilityLabel={`Choose ${mealLabels[meal].toLowerCase()} dishes`}
        size="small"
        onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal } })}
      />
    </View>
  );
}

type LinkRowProps = { label: string; detail?: string; last?: boolean; onPress: () => void };

function LinkRow({ label, detail, last, onPress }: LinkRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`h-14 flex-row items-center justify-between border-t border-line px-4 active:opacity-60 ${
        last ? 'border-b' : ''
      }`}
    >
      <Text className="text-body text-foreground">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        {detail && <Text className="text-body text-muted">{detail}</Text>}
        <Icon name="forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}
