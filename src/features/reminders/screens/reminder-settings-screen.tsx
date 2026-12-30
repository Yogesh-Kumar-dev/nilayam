import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime } from '@/shared/lib/dates';
import { askForExactTimes, askToNotify } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Choices, Section } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { GroupTitle, Lines, Tile } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { BlockedNotice } from '../components/blocked-notice';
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

  return (
    <TaskScreen room="reminders" title="Reminders">
        {anyOn && <BlockedNotice status={status} onChange={refresh} />}
        <ToggleRow
          label="Medicines"
          detail="At the time of each dose"
          value={settings.medicines}
          onChange={(medicines) =>
            turn(medicines, () => changeReminderSettings(db, { medicines, asked: true }))
          }
        />
        <ToggleRow
          label="Birthdays and anniversaries"
          detail="On the days you choose for each"
          value={settings.dates}
          onChange={(dates) => turn(dates, () => changeReminderSettings(db, { dates }))}
        />
        <ToggleRow
          label="Water"
          detail={`Between ${formatTime(water.from)} and ${formatTime(water.to)}`}
          value={water.remind}
          onChange={(remind) => turn(remind, () => changeWaterSettings(db, { remind }))}
        />

        {settings.medicines && (
          <>
            <GroupTitle label="Medicine reminders" />
            <Section label="Remind me again if I haven’t taken it">
              <Choices
                label="Remind me again if I haven’t taken it"
                options={AGAIN}
                value={String(settings.again) as (typeof AGAIN)[number]['value']}
                onChange={(value) =>
                  changeReminderSettings(db, {
                    again: Number(value) as ReminderSettings['again'],
                  })
                }
              />
            </Section>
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
            {status && (
              <Tile>
                <Lines
                  title="Exact times"
                  lines={[status.exact ? 'On' : 'Off, so reminders can come late']}
                />
                {!status.exact && (
                  <Button
                    label="Allow"
                    accessibilityLabel="Allow exact times"
                    size="small"
                    onPress={async () => {
                      await askForExactTimes();
                      refresh();
                      await syncReminders(db);
                    }}
                  />
                )}
              </Tile>
            )}
          </>
        )}
    </TaskScreen>
  );
}
