import { colors } from '@/shared/theme/colors';

import { Switch } from './reacticx/switch';

type Props = { label: string; value: boolean; onChange: (value: boolean) => void };

/** An on and off switch. `label` is for screen readers. */
export function Toggle({ label, value, onChange }: Props) {
  return (
    <Switch
      accessibilityLabel={label}
      checked={value}
      onCheckedChange={onChange}
      trackColor={colors.foreground}
      thumbColor={value ? colors.background : colors.foreground}
    />
  );
}
