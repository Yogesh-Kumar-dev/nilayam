import { useIsFocused } from 'expo-router';
import { Text, View } from 'react-native';

import {
  changeReminderSettings,
  getReminderSettings,
} from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { askToNotify } from '@/shared/notifications/device';
import { Icon } from '@/shared/ui/icon';
import { Pill } from '@/shared/ui/pill';
import { Tray } from '@/shared/ui/reacticx/tray';
import { trayPalette } from '@/shared/ui/tray-palette';

import { getMedicines, isFinished } from '../medicines';

/** Offers reminders once, as soon as there is a medicine to be reminded of. */
export function ReminderOffer({ today }: { today: string }) {
  const db = useDb();
  const focused = useIsFocused();
  const due = useQuery(
    (d) =>
      !getReminderSettings(d).asked &&
      getMedicines(d).some((m) => m.remind && !isFinished(m, today)),
  );
  const answer = (medicines: boolean) => changeReminderSettings(db, { asked: true, medicines });

  return (
    <Tray
      open={due && focused}
      onOpenChange={(open) => !open && answer(false)}
      theme="dark"
      palette={trayPalette}
    >
      <Tray.Content>
        <View className="gap-3 px-4 pb-4 pt-5">
          <View className="items-center">
            <Icon name="bell" size={32} />
          </View>
          <Text
            accessibilityRole="header"
            className="text-center text-title font-semibold text-foreground"
          >
            Remind you when it’s time?
          </Text>
          <Text className="mb-2 text-center text-body text-muted">
            You’ll get a notification for each dose. Your phone will ask you to allow it.
          </Text>
          <Pill
            label="Turn on reminders"
            filled
            onPress={async () => answer(await askToNotify())}
          />
          <Pill label="Not now" onPress={() => answer(false)} />
        </View>
      </Tray.Content>
    </Tray>
  );
}
