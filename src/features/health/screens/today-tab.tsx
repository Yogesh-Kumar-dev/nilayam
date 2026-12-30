import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDay, formatTime, minutesNow, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { Empty } from '@/shared/ui/empty';
import { Pill } from '@/shared/ui/pill';

import { foodLabels } from '../labels';
import { getDoses, getMedicines, takeDose, undoDose, type Dose } from '../medicines';

/** The medicines due today. Tapping one marks it as taken, and again undoes it. */
export function TodayTab({ today }: { today: string }) {
  const db = useDb();
  const { doses, hasMedicines } = useQuery((d) => ({
    doses: getDoses(d, today),
    hasMedicines: getMedicines(d).length > 0,
  }));
  const left = doses.filter((d) => d.takenAt === null).length;

  if (doses.length === 0) {
    return hasMedicines ? (
      <Empty title="Nothing to take today" text="Medicines show up here on the days they are due." />
    ) : (
      <Empty
        title="No medicines yet"
        text="Add what you take, and each day’s doses will be listed here."
        action={{ label: 'Add a medicine', onPress: () => router.push('/medicine') }}
      />
    );
  }

  return (
    <ScrollView className="flex-1" contentContainerClassName="pb-6">
      <View className="border-b border-line p-4">
        <Text className="text-body font-semibold text-foreground">
          {WEEKDAYS[weekdayOf(today)]}, {formatDay(today)}
        </Text>
        <Text accessibilityLiveRegion="polite" className="text-body text-muted">
          {left === 0 ? 'All taken' : `${left} left to take`}
        </Text>
      </View>
      {doses.map((dose) => (
        <DoseRow
          key={`${dose.medicineId}:${dose.minuteOfDay}`}
          dose={dose}
          onPress={() =>
            dose.takenAt === null
              ? takeDose(db, today, dose, minutesNow())
              : undoDose(db, today, dose)
          }
        />
      ))}
    </ScrollView>
  );
}

function DoseRow({ dose, onPress }: { dose: Dose; onPress: () => void }) {
  const { name, food, issueName, minuteOfDay, takenAt } = dose;
  const taken = takenAt !== null;
  const how = food === 'any' ? dose.dose : `${dose.dose} ${foodLabels[food].toLowerCase()}`;
  return (
    <View className="flex-row items-center gap-3 border-b border-line px-4 py-3.5">
      <View className="flex-1">
        <Text className="text-meta text-muted">
          {formatTime(minuteOfDay)}
          {taken ? `, taken at ${formatTime(takenAt)}` : ''}
        </Text>
        <Text className={`text-body font-semibold ${taken ? 'text-muted' : 'text-foreground'}`}>
          {name}
        </Text>
        <Text className={`text-body ${taken ? 'text-muted' : 'text-foreground'}`}>{how}</Text>
        {issueName && <Text className="text-body text-muted">For {issueName}</Text>}
      </View>
      <Pill
        label={taken ? 'Taken' : 'Take'}
        accessibilityLabel={`${taken ? 'Taken, undo' : 'Take'} ${name}, ${how}, ${formatTime(minuteOfDay)}`}
        size="small"
        filled={!taken}
        onPress={onPress}
      />
    </View>
  );
}
