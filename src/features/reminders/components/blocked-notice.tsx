import { Text, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { askToNotify } from '@/shared/notifications/device';
import type { Status } from '@/shared/notifications/types';
import { Pill } from '@/shared/ui/pill';

import { syncReminders } from '../sync';

type Props = { status: Status | null; onChange: () => void };

/** Shown where reminders are on in the app but the phone doesn't allow them. */
export function BlockedNotice({ status, onChange }: Props) {
  const db = useDb();
  if (!status || status.allowed) return null;
  return (
    <View className="flex-row items-center gap-3 border-b border-line p-4">
      <View className="flex-1">
        <Text className="text-body font-semibold text-foreground">Notifications are off</Text>
        <Text className="text-body text-muted">Allow them, or no reminders will come.</Text>
      </View>
      <Pill
        label="Allow"
        accessibilityLabel="Allow notifications"
        size="small"
        filled
        onPress={async () => {
          await askToNotify();
          onChange();
          await syncReminders(db);
        }}
      />
    </View>
  );
}
