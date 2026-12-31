import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Blessing } from '@/features/reminders/components/blessing';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime, minutesNow, timeOn, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { feelDone } from '@/shared/lib/touch';
import { useMinute } from '@/shared/lib/use-minute';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { WaterCard } from '../components/water-card';
import { foodLabels } from '../labels';
import { getDoses, getMedicines, markDose, undoDose, type Dose } from '../medicines';

const LATE_AFTER = 15;

/** Today's water, then the medicines due. */
export const TodayTab = ({ today }: { today: string }) => (
  <>
    <WaterCard today={today} />
    <Doses today={today} />
  </>
);

function Doses({ today }: { today: string }) {
  const db = useDb();
  const { doses, hasMedicines } = useQuery((d) => ({
    doses: getDoses(d, today),
    hasMedicines: getMedicines(d).length > 0,
  }));
  const now = useMinute();
  const [blessed, setBlessed] = useState(false);
  const take = (dose: Dose) => {
    feelDone();
    markDose(db, today, dose, minutesNow());
    // Once for each time of day, after the last of them.
    const more = doses.some(
      (d) => d !== dose && d.minuteOfDay === dose.minuteOfDay && d.outcome === null,
    );
    if (!more) setBlessed(true);
  };
  const lateness = (d: Dose) => {
    const due = timeOn(today, d.minuteOfDay);
    // A time that had already passed when the medicine was added isn't late.
    if (d.outcome !== null || d.addedAt * 1000 > due) return 0;
    const minutes = Math.floor((now - due) / 60_000);
    return minutes >= LATE_AFTER ? minutes : 0;
  };
  const count = (outcome: Dose['outcome']) => doses.filter((d) => d.outcome === outcome).length;
  const taken = count('taken');
  const skipped = count('skipped');
  const late = doses.filter((d) => lateness(d) > 0).length;
  const coming = count(null) - late;
  const summary = [
    taken > 0 && `${taken} taken`,
    skipped > 0 && `${skipped} skipped`,
    late > 0 && `${late} late`,
    coming > 0 && `${coming} to come`,
  ]
    .filter(Boolean)
    .join(', ');

  if (doses.length === 0) {
    return hasMedicines ? (
      <Empty
        title="Nothing to take today"
        text="Medicines show up here on the days they are due."
      />
    ) : (
      <Empty
        title="No medicines yet"
        text="Add what you take, and each day’s doses will be listed here."
        action={{ label: 'Add a medicine', onPress: () => router.push('/medicine') }}
      />
    );
  }

  return (
    <>
      <View className="flex-row items-center justify-between gap-3 pb-1 pt-2">
        <View className="flex-1">
          <Text accessibilityRole="header" className="font-display text-heading text-foreground">
            {WEEKDAYS[weekdayOf(today)]}
          </Text>
          <Text accessibilityLiveRegion="polite" className="text-sub text-muted">
            {summary}
          </Text>
        </View>
        {doses.length <= 6 && (
          <Windows count={doses.length} lit={taken} width={26} height={36} gap={5} />
        )}
      </View>
      {doses.map((dose) => (
        <DoseTile
          key={`${dose.medicineId}:${dose.minuteOfDay}`}
          dose={dose}
          late={lateness(dose)}
          onTake={() => take(dose)}
          onSkip={() => markDose(db, today, dose, minutesNow(), 'skipped')}
          onUndo={() => undoDose(db, today, dose)}
        />
      ))}
      {blessed && <Blessing moment="bless" onClose={() => setBlessed(false)} />}
      {late > 0 && (
        <Text className="px-1 pt-1.5 text-sub text-muted">
          Missed a dose? Follow the leaflet or ask your pharmacist. Don’t double the next one unless
          they say so.
        </Text>
      )}
    </>
  );
}

type DoseTileProps = {
  dose: Dose;
  /** Minutes late, or 0. */
  late: number;
  onTake: () => void;
  onSkip: () => void;
  onUndo: () => void;
};

const lateText = (minutes: number) =>
  minutes < 60 ? `${minutes} min late` : `${Math.floor(minutes / 60)} hr late`;

function DoseTile({ dose, late, onTake, onSkip, onUndo }: DoseTileProps) {
  const { name, food, issueName, minuteOfDay, takenAt, outcome } = dose;
  const done = outcome !== null;
  const how = food === 'any' ? dose.dose : `${dose.dose} ${foodLabels[food].toLowerCase()}`;
  const about = `${name}, ${how}, ${formatTime(minuteOfDay)}`;
  const above = [
    formatTime(minuteOfDay),
    late > 0 && lateText(late),
    takenAt !== null && `${outcome} at ${formatTime(takenAt)}`,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <Tile>
      <Lines
        above={above}
        alert={late > 0}
        title={name}
        lines={[how, issueName && `For ${issueName}`]}
        quiet={outcome === 'skipped'}
      />
      {late > 0 && (
        <Button label="Skip" accessibilityLabel={`Skip ${about}`} size="small" onPress={onSkip} />
      )}
      {done ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${outcome === 'taken' ? 'Taken' : 'Skipped'}, undo ${about}`}
          onPress={onUndo}
          className="min-h-11 flex-row items-center gap-1.5 pl-2 active:opacity-60"
        >
          {outcome === 'taken' && <Icon name="check" size={20} strong />}
          <Text className="font-semibold text-body text-foreground">
            {outcome === 'taken' ? 'Taken' : 'Skipped'}
          </Text>
        </Pressable>
      ) : (
        <Button
          label="Take"
          accessibilityLabel={`Take ${about}`}
          size="small"
          main
          onPress={onTake}
        />
      )}
    </Tile>
  );
}
