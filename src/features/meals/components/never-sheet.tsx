import { Button } from '@/shared/ui/button';
import { Sheet } from '@/shared/ui/sheet';

import { NEVER_REASONS, type NeverReason } from '../constants';
import { reasonLabels } from '../labels';

const OWN = NEVER_REASONS.map((reason) => ({ reason, label: reasonLabels[reason] }));

type Props = {
  open: boolean;
  name: string;
  text?: string;
  /** What to offer. All of them in your own words, unless given. */
  reasons?: { reason: NeverReason; label: string }[];
  onReason: (reason: NeverReason) => void;
  onClose: () => void;
};

/** Asks why, after a dish is swiped away. The "never" is already saved. */
export function NeverSheet({
  open,
  name,
  text = 'It won’t show again, unless you want to try it later.',
  reasons = OWN,
  onReason,
  onClose,
}: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={`Why not ${name}?`} text={text}>
      {reasons.map(({ reason, label }) => (
        <Button key={reason} label={label} onPress={() => onReason(reason)} />
      ))}
      <Button label="Skip" main onPress={onClose} />
    </Sheet>
  );
}
