import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDay, formatTime, minutesNow, timeOn, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useMinute } from '@/shared/lib/use-minute';
import { Empty } from '@/shared/ui/empty';
import { Pill } from '@/shared/ui/pill';

import { foodLabels } from '../labels';
import { getDoses, getMedicines, markDose, undoDose, type Dose } from '../medicines';

const LATE_AFTER = 15;

/** The medicines due today. Tapping one marks it as taken, and again undoes it. */
export function TodayTab({ today }: { today: string }) {
  const db = useDb();
  const { doses, hasMedicines } = useQuery((d) => ({
    doses: getDoses(d, today),
    hasMedicines: getMedicines(d).length > 0,
  }));
  const now = useMinute();
  const lateness = (d: Dose) => {
    const due = timeOn(today, d.minuteOfDay);
    // A time that had already passed when the medicine was added isn't late.
    if (d.outcome !== null || d.addedAt * 1000 > due) return 0;
    const minutes = Math.floor((now - due) / 60_000);
    return minutes >= LATE_AFTER ? minutes : 0;
  };
  const left = doses.filter((d) => d.outcome === null).length;
  const late = doses.filter((d) => lateness(d) > 0).length;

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
          {left === 0 ? 'Nothing left to take' : `${left} left to take${late > 0 ? `, ${late} late` : ''}`}
        </Text>
      </View>
      {doses.map((dose) => (
        <DoseRow
          key={`${dose.medicineId}:${dose.minuteOfDay}`}
          dose={dose}
          late={lateness(dose)}
          onTake={() => markDose(db, today, dose, minutesNow())}
          onSkip={() => markDose(db, today, dose, minutesNow(), 'skipped')}
          onUndo={() => undoDose(db, today, dose)}
        />
      ))}
      {late > 0 && (
        <Text className="p-4 text-body text-muted">
          Missed a dose? Follow the leaflet or ask your pharmacist. Don’t double the next one unless
          they say so.
        </Text>
      )}
    </ScrollView>
  );
}

type DoseRowProps = {
  dose: Dose;
  /** Minutes late, or 0. */
  late: number;
  onTake: () => void;
  onSkip: () => void;
  onUndo: () => void;
};

const lateText = (minutes: number) =>
  minutes < 60 ? `${minutes} min late` : `${Math.floor(minutes / 60)} hr late`;

function DoseRow({ dose, late, onTake, onSkip, onUndo }: DoseRowProps) {
  const { name, food, issueName, minuteOfDay, takenAt, outcome } = dose;
  const done = outcome !== null;
  const how = food === 'any' ? dose.dose : `${dose.dose} ${foodLabels[food].toLowerCase()}`;
  const about = `${name}, ${how}, ${formatTime(minuteOfDay)}`;
  return (
    <View className="flex-row items-center gap-3 border-b border-line px-4 py-3.5">
      <View className="flex-1">
        <Text className={`text-meta ${late > 0 ? 'font-semibold text-foreground' : 'text-muted'}`}>
          {formatTime(minuteOfDay)}
          {late > 0 ? `, ${lateText(late)}` : ''}
          {takenAt !== null ? `, ${outcome} at ${formatTime(takenAt)}` : ''}
        </Text>
        <Text className={`text-body font-semibold ${done ? 'text-muted' : 'text-foreground'}`}>
          {name}
        </Text>
        <Text className={`text-body ${done ? 'text-muted' : 'text-foreground'}`}>{how}</Text>
        {issueName && <Text className="text-body text-muted">For {issueName}</Text>}
      </View>
      {late > 0 && (
        <Pill label="Skip" accessibilityLabel={`Skip ${about}`} size="small" onPress={onSkip} />
      )}
      {done ? (
        <Pill
          label={outcome === 'taken' ? 'Taken' : 'Skipped'}
          accessibilityLabel={`${outcome === 'taken' ? 'Taken' : 'Skipped'}, undo ${about}`}
          size="small"
          onPress={onUndo}
        />
      ) : (
        <Pill
          label="Take"
          accessibilityLabel={`Take ${about}`}
          size="small"
          filled
          onPress={onTake}
        />
      )}
    </View>
  );
}
