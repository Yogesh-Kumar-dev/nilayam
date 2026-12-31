import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { canFillScreen, openFillScreenSettings } from '@/shared/alarms/device';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime } from '@/shared/lib/dates';
import { askForExactTimes, askToNotify } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { faceLabels } from '@/shared/ui/characters/cast';
import { StillCharacter } from '@/shared/ui/characters/character';
import { Choices, Section, ValueRow } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { GroupTitle, Lines, Tile } from '@/shared/ui/tile';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { Toggle, ToggleRow } from '@/shared/ui/toggle';

import { BlockedNotice } from '../components/blocked-notice';
import { ringOptions, type Ring } from '../constants';
import {
  changeReminderSettings,
  changeWaterSettings,
  getReminderSettings,
  getWaterSettings,
  type ReminderSettings,
} from '../settings';
import { syncReminders } from '../sync';

const AGAIN = [
  { value: '15', label: 'After 15 min' },
  { value: '30', label: 'After 30 min' },
  { value: '0', label: 'No' },
] as const;

export function ReminderSettingsScreen() {
  const db = useDb();
  const { status, refresh } = useNotificationStatus();
  const { settings, water } = useQuery((d) => ({
    settings: getReminderSettings(d),
    water: getWaterSettings(d),
  }));
  const anyOn = settings.medicines || settings.dates || water.remind;

  /** Saves a switch, and asks for permission when turning one on. */
  const turn = async (on: boolean, save: () => void) => {
    save();
    if (!on) return;
    await askToNotify();
    refresh();
    await syncReminders(db);
  };

  const [sheet, setSheet] = useState<'quietFrom' | 'quietTo' | null>(null);
  const [opened, setOpened] = useState(0);
  const openSheet = (which: NonNullable<typeof sheet>) => {
    setOpened((n) => n + 1);
    setSheet(which);
  };
  const fills = canFillScreen();

  return (
    <TaskScreen room="household" title="Reminders">
      {anyOn && <BlockedNotice status={status} onChange={refresh} />}
      {!fills && (
        <Tile>
          <Lines title="Full-screen alarms are off" lines={['You’ll only see a banner.']} />
          <Button
            label="Allow"
            accessibilityLabel="Allow full-screen alarms"
            size="small"
            main
            onPress={openFillScreenSettings}
          />
        </Tile>
      )}
      <Kind
        title="Medicines"
        detail="At the time of each dose"
        on={settings.medicines}
        onSwitch={(medicines) =>
          turn(medicines, () => changeReminderSettings(db, { medicines, asked: true }))
        }
        ring={settings.medicineRing}
        onRing={(medicineRing) => changeReminderSettings(db, { medicineRing })}
      />
      <Kind
        title="Chores"
        detail="For new ones. You can change it for each chore."
        ring={settings.choreRing}
        onRing={(choreRing) => changeReminderSettings(db, { choreRing })}
      />
      <Kind
        title="Water"
        detail={`Between ${formatTime(water.from)} and ${formatTime(water.to)}`}
        on={water.remind}
        onSwitch={(remind) => turn(remind, () => changeWaterSettings(db, { remind }))}
        ring={water.ring}
        onRing={(ring) => changeWaterSettings(db, { ring })}
      />
      <ToggleRow
        label="Dates and things that are due"
        detail="A notification on the days you choose"
        value={settings.dates}
        onChange={(dates) => turn(dates, () => changeReminderSettings(db, { dates }))}
      />

      <GroupTitle label="When an alarm rings" />
      <Tile
        accessibilityLabel={`Who knocks? ${faceLabels[settings.who.face]}`}
        onPress={() => router.push('/who-knocks')}
        className="flex-row items-center gap-3 overflow-hidden py-2 pl-3 pr-3.5"
      >
        <StillCharacter who={settings.who} width={58} />
        <Lines title="Who knocks?" lines={[faceLabels[settings.who.face]]} />
        <Icon name="forward" size={18} />
      </Tile>
      <Tile>
        <Lines
          title="If you don’t answer"
          lines={['It rings for 1 minute, then twice more, 5 minutes apart.']}
        />
      </Tile>
      <ToggleRow
        label="Vibrate"
        detail="Along with the knocking"
        value={settings.vibrate}
        onChange={(vibrate) => changeReminderSettings(db, { vibrate })}
      />
      <ToggleRow
        label="Quiet hours"
        detail={
          settings.quiet
            ? `${formatTime(settings.quietFrom)} to ${formatTime(settings.quietTo)}. Medicines still ring.`
            : 'Off'
        }
        value={settings.quiet}
        onChange={(quiet) => changeReminderSettings(db, { quiet })}
      />
      {settings.quiet && (
        <>
          <ValueRow label="From" value={formatTime(settings.quietFrom)} onPress={() => openSheet('quietFrom')} />
          <ValueRow label="Until" value={formatTime(settings.quietTo)} onPress={() => openSheet('quietTo')} />
        </>
      )}

      {settings.medicines && (
        <>
          <GroupTitle label="Medicines" />
          <ToggleRow
            label="Show medicine names"
            detail={
              settings.showNames
                ? 'Anyone who sees your phone can read them'
                : 'Hidden, so others can’t read them'
            }
            value={settings.showNames}
            onChange={(showNames) => changeReminderSettings(db, { showNames })}
          />
          {settings.medicineRing === 'notify' && (
            <Section label="Remind me again if I haven’t taken it">
              <Choices
                label="Remind me again if I haven’t taken it"
                options={AGAIN}
                value={String(settings.again) as (typeof AGAIN)[number]['value']}
                onChange={(value) =>
                  changeReminderSettings(db, { again: Number(value) as ReminderSettings['again'] })
                }
              />
            </Section>
          )}
        </>
      )}
      {status && !status.exact && (
        <Tile>
          <Lines title="Exact times are off" lines={['Reminders can come late.']} />
          <Button
            label="Allow"
            accessibilityLabel="Allow exact times"
            size="small"
            main
            onPress={async () => {
              await askForExactTimes();
              refresh();
              await syncReminders(db);
            }}
          />
        </Tile>
      )}
      <TimeSheet
        key={opened}
        open={sheet !== null}
        name={sheet === 'quietTo' ? 'Quiet ends' : 'Quiet starts'}
        value={settings[sheet ?? 'quietFrom']}
        onClose={() => setSheet(null)}
        onSave={(time) => {
          if (sheet) changeReminderSettings(db, { [sheet]: time });
          setSheet(null);
        }}
      />
    </TaskScreen>
  );
}

type KindProps = {
  title: string;
  detail: string;
  /** Left out for chores, which are always on. */
  on?: boolean;
  onSwitch?: (on: boolean) => void;
  ring: Ring;
  onRing: (ring: Ring) => void;
};

/** One kind of reminder, and how loud it is. */
function Kind({ title, detail, on = true, onSwitch, ring, onRing }: KindProps) {
  return (
    <Tile className="gap-2.5 px-3.5 py-3">
      <View className="flex-row items-center gap-3">
        <Lines title={title} lines={[detail]} />
        {onSwitch && <Toggle label={title} value={on} onChange={onSwitch} />}
      </View>
      {on && (
        <Choices label={`${title} remind with`} options={ringOptions} value={ring} onChange={onRing} wide compact />
      )}
    </Tile>
  );
}
