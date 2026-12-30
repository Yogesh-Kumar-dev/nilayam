import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime } from '@/shared/lib/dates';
import { askForExactTimes, askToNotify } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Choices, Section } from '@/shared/ui/form';
import { Pill } from '@/shared/ui/pill';
import { ScreenHeader } from '@/shared/ui/screen-header';
import { ToggleRow } from '@/shared/ui/toggle-row';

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
  const insets = useSafeAreaInsets();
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
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Reminders" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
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
            <Text
              accessibilityRole="header"
              className="border-b border-line px-4 pb-2 pt-5 text-meta text-muted"
            >
              Medicine reminders
            </Text>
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
              <View className="flex-row items-center gap-3 border-b border-line p-4">
                <View className="flex-1">
                  <Text className="text-body font-semibold text-foreground">Exact times</Text>
                  <Text className="text-body text-muted">
                    {status.exact ? 'On' : 'Off, so reminders can come late'}
                  </Text>
                </View>
                {!status.exact && (
                  <Pill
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
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
