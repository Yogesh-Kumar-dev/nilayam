import { useDb } from '@/shared/db/provider';
import { askToNotify } from '@/shared/notifications/device';
import type { Status } from '@/shared/notifications/types';
import { Button } from '@/shared/ui/button';
import { Lines, Tile } from '@/shared/ui/tile';

import { syncReminders } from '../sync';

type Props = { status: Status | null; onChange: () => void };

/** Shown where reminders are on in the app but the phone doesn't allow them. */
export function BlockedNotice({ status, onChange }: Props) {
  const db = useDb();
  if (!status || status.allowed) return null;
  return (
    <Tile>
      <Lines
        title="Notifications are off"
        lines={['Allow them, or no reminders will come.']}
      />
      <Button
        label="Allow"
        accessibilityLabel="Allow notifications"
        size="small"
        main
        onPress={async () => {
          await askToNotify();
          onChange();
          await syncReminders(db);
        }}
      />
    </Tile>
  );
}
