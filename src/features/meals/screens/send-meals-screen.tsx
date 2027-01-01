import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';

import { callFamily, getFamilyName } from '@/features/family/family-name';
import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatTime } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { sendPicture } from '@/shared/picture/device';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Choices, ValueRow } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { ToggleRow } from '@/shared/ui/toggle';

import { MenuPicture } from '../components/menu-picture';
import { getNames } from '../plan/describe';
import { changeSendSettings, getMenu, getSendSettings, markSent } from '../plan/menu';
import { joinNames } from '../table';

type When = 'today' | 'tomorrow';
const options: { value: When; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
];

/** A day's meals as a picture, to see first and then send to the family's group. */
export function SendMealsScreen({ tomorrow = false }: { tomorrow?: boolean }) {
  const today = useToday();
  const [when, setWhen] = useState<When>(tomorrow ? 'tomorrow' : 'today');
  const day = when === 'today' ? today : addDays(today, 1);
  return <SendDay key={day} day={day} today={today} when={when} onWhen={setWhen} />;
}

type Props = { day: string; today: string; when: When; onWhen: (when: When) => void };

function SendDay({ day, today, when, onWhen }: Props) {
  const db = useDb();
  const picture = useRef<ComponentRef<typeof View>>(null);
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  const [sheet, setSheet] = useState(false);
  const { status, refresh } = useNotificationStatus();
  const { menu, names, family, settings } = useQuery((d) => ({
    menu: getMenu(d, day),
    names: getNames(d),
    family: getFamilyName(d),
    settings: getSendSettings(d),
  }));
  const { meals, missing } = menu;
  const { remind, remindAt } = settings;

  const send = async () => {
    setState('busy');
    try {
      await sendPicture(picture, when === 'today' ? 'Today’s meals' : 'Tomorrow’s meals');
      markSent(db, day, today);
      setState('ready');
    } catch {
      setState('failed');
    }
  };

  return (
    <TaskScreen
      room="meals"
      title="Send the meals"
      footer={
        meals.length > 0 && (
          <>
            {state === 'failed' && (
              <Text accessibilityLiveRegion="polite" className="text-center text-sub text-alert">
                The picture couldn’t be made. Try again.
              </Text>
            )}
            <Button label="Send" icon="send" main disabled={state === 'busy'} onPress={send} />
          </>
        )
      }
    >
      <Choices label="Which day" options={options} value={when} onChange={onWhen} wide />
      {meals.length === 0 ? (
        <Empty
          title={`Nothing planned ${when}`}
          text="Choose the meals first, then send them."
          action={{ label: 'Plan the meals', onPress: () => router.dismissTo('/meals') }}
        />
      ) : (
        <>
          {/* The corners are only for here. The picture itself is square. */}
          <View className="overflow-hidden rounded-[20px] border border-faint">
            <MenuPicture
              ref={picture}
              day={day}
              today={when === 'today'}
              home={family ? callFamily(family) : 'Nilayam'}
              meals={meals}
              names={names}
            />
          </View>
          <Text className="px-1 text-center text-sub text-muted">
            {missing.length > 0
              ? `${joinNames(missing)} ${missing.length === 1 ? 'isn’t' : 'aren’t'} decided yet, so the picture leaves ${missing.length === 1 ? 'it' : 'them'} out.`
              : 'This is the picture your family gets. Allergies aren’t on it.'}
          </Text>
          <Button label="Change a meal" onPress={() => router.dismissTo('/meals')} />
          <ToggleRow
            label="Remind me every morning"
            detail={remind ? 'Until they’re sent that day' : 'Off'}
            value={remind}
            onChange={(on) => changeSendSettings(db, { remind: on })}
          />
          {remind && (
            <>
              <ValueRow label="At" value={formatTime(remindAt)} onPress={() => setSheet(true)} />
              <BlockedNotice status={status} onChange={refresh} />
            </>
          )}
          <TimeSheet
            key={remindAt}
            open={sheet}
            name="Reminder"
            value={remindAt}
            onClose={() => setSheet(false)}
            onSave={(time) => {
              changeSendSettings(db, { remindAt: time });
              setSheet(false);
            }}
          />
        </>
      )}
    </TaskScreen>
  );
}
