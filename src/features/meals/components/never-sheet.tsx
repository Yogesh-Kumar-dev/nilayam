import { Button } from '@/shared/ui/button';
import { Sheet } from '@/shared/ui/sheet';

import { NEVER_REASONS, type NeverReason } from '../constants';
import { reasonLabels } from '../labels';

type Props = {
  open: boolean;
  name: string;
  onReason: (reason: NeverReason) => void;
  onClose: () => void;
};

/** Asks why, after a dish is swiped away. The "never" is already saved. */
export function NeverSheet({ open, name, onReason, onClose }: Props) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${name} won’t show again`}
      text="Tap a reason, or skip"
    >
      {NEVER_REASONS.map((reason) => (
        <Button key={reason} label={reasonLabels[reason]} onPress={() => onReason(reason)} />
      ))}
      <Button label="Skip" main onPress={onClose} />
    </Sheet>
  );
}
