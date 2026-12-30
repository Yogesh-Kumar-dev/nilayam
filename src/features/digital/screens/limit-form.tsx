import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { EVERY_DAY, formatDays } from '@/shared/lib/dates';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DeleteButton, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { WeekdayPicker } from '@/shared/ui/weekday-picker';

import { AppIcon } from '../components/app-icon';
import { MAX_MINUTES, MIN_MINUTES, STEP_MINUTES, USUAL_MINUTES } from '../constants';
import { deleteLimit, getLimits, saveLimit } from '../limits';
import { formatSpan } from '../screen-time';
import { useScreenTime } from '../use-screen-time';

export function LimitForm({ app, name: given }: { app?: string; name?: string }) {
  const db = useDb();
  const time = useScreenTime();
  const [saved] = useState(() => getLimits(db).find((l) => l.app === app));
  const [minutes, setMinutes] = useState<number | null>(saved?.minutes ?? null);
  const [daysMask, setDaysMask] = useState(saved?.daysMask ?? EVERY_DAY);
  const name = saved?.name ?? given;
  if (!app || !name) return <Redirect href="/digital" />;

  const today =
    time.status === 'ready' ? (time.days.at(-1)?.apps.find((a) => a.app === app)?.ms ?? 0) : null;
  // The first six days are whole, so today doesn't pull the average down.
  const before = time.status === 'ready' ? time.days.slice(0, -1).filter((d) => d.total > 0) : [];
  const usual =
    before.reduce((sum, d) => sum + (d.apps.find((a) => a.app === app)?.ms ?? 0), 0) /
    Math.max(1, before.length);

  const save = async () => {
    if (minutes === null) return;
    saveLimit(db, { app, name, minutes, daysMask });
    await askToNotify();
    goBack();
  };

  return (
    <TaskScreen
      room="digital"
      title={saved ? 'Change limit' : 'Set a limit'}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          <AppIcon app={app} name={name} size={72} onWall />
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {name}
            </Text>
            {today !== null && (
              <Text className="text-body text-foreground">
                {formatSpan(today)} today
                {usual >= 60_000 ? `, usually ${formatSpan(usual)} a day` : ''}
              </Text>
            )}
          </View>
        </View>
      }
      footer={
        <>
          {minutes === null && (
            <Text className="text-center text-sub text-muted">Choose how long.</Text>
          )}
          <Button label="Save limit" main disabled={minutes === null} onPress={save} />
        </>
      }
    >
      <Section label="How long each day?">
        <Wrap>
          {USUAL_MINUTES.map((m) => (
            <Chip
              key={m}
              label={formatSpan(m * 60_000)}
              on={m === minutes}
              role="radio"
              onPress={() => setMinutes(m)}
            />
          ))}
        </Wrap>
        {minutes !== null && (
          <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
            <Lines title={formatSpan(minutes * 60_000)} />
            <Button
              label="−"
              accessibilityLabel="5 minutes less"
              size="small"
              disabled={minutes <= MIN_MINUTES}
              onPress={() => setMinutes(Math.max(MIN_MINUTES, minutes - STEP_MINUTES))}
            />
            <Button
              label="+"
              accessibilityLabel="5 minutes more"
              size="small"
              disabled={minutes >= MAX_MINUTES}
              onPress={() => setMinutes(Math.min(MAX_MINUTES, minutes + STEP_MINUTES))}
            />
          </Tile>
        )}
      </Section>
      <Section label="On which days?" hint={formatDays(daysMask)}>
        <WeekdayPicker label="Limit it" value={daysMask} onChange={setDaysMask} />
      </Section>
      <Text className="pt-1.5 text-sub text-muted">
        You’ll get a notification when the time is up. The app stays open, so what you do next is
        up to you.
      </Text>
      {saved && (
        <View className="pt-3">
          <DeleteButton
            label="Remove this limit"
            onDelete={() => {
              deleteLimit(db, app);
              goBack();
            }}
          />
        </View>
      )}
    </TaskScreen>
  );
}
