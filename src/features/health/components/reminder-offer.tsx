import { useIsFocused } from 'expo-router';
import { View } from 'react-native';

import {
  changeReminderSettings,
  getReminderSettings,
} from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { askToNotify } from '@/shared/notifications/device';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Sheet } from '@/shared/ui/sheet';

import { getMedicines, isFinished } from '../medicines';

/** Offers reminders once, as soon as there is a medicine to be reminded of. */
export function ReminderOffer({ today }: { today: string }) {
  const db = useDb();
  const { accent } = useRoom();
  const focused = useIsFocused();
  const due = useQuery(
    (d) =>
      !getReminderSettings(d).asked &&
      getMedicines(d).some((m) => m.remind && !isFinished(m, today)),
  );
  const answer = (medicines: boolean) => changeReminderSettings(db, { asked: true, medicines });

  return (
    <Sheet
      open={due && focused}
      onClose={() => answer(false)}
      title="Remind you when it’s time?"
      text="You’ll get a notification for each dose. Your phone will ask you to allow it."
    >
      <View
        aria-hidden
        style={{ backgroundColor: accent }}
        className="mb-2 h-[76px] w-[68px] items-center justify-center self-center rounded-b-xl rounded-t-[34px]"
      >
        <Icon name="bell" size={34} />
      </View>
      <Button label="Turn on reminders" main onPress={async () => answer(await askToNotify())} />
      <Button label="Not now" onPress={() => answer(false)} />
    </Sheet>
  );
}
