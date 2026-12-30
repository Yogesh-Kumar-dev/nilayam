import { Pressable, Text, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { Pill } from '@/shared/ui/pill';
import { Tray } from '@/shared/ui/reacticx/tray';

import { NEVER_REASONS, type NeverReason } from '../constants';
import { reasonLabels } from '../labels';

const palette = {
  surface: colors.surface,
  border: colors.line,
  handle: colors.outline,
  text: colors.foreground,
  mutedText: colors.muted,
  backdrop: 'rgba(0,0,0,0.6)',
};

type Props = {
  open: boolean;
  name: string;
  onReason: (reason: NeverReason) => void;
  onClose: () => void;
};

/** Asks why, after a dish is swiped away. The "never" is already saved. */
export function NeverSheet({ open, name, onReason, onClose }: Props) {
  return (
    <Tray open={open} onOpenChange={(next) => !next && onClose()} theme="dark" palette={palette}>
      <Tray.Content>
        <View className="px-4 pb-4 pt-3">
          <Text
            accessibilityRole="header"
            className="text-center text-title font-semibold text-foreground"
          >
            {name} won’t show again
          </Text>
          <Text className="mb-4 mt-1 text-center text-body text-muted">
            Tap a reason, or skip
          </Text>
          <View className="overflow-hidden rounded-2xl bg-raised">
            {NEVER_REASONS.map((reason, i) => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                onPress={() => onReason(reason)}
                className={`h-[52px] justify-center px-4 active:opacity-60 ${
                  i > 0 ? 'border-t border-line' : ''
                }`}
              >
                <Text className="text-body font-semibold text-foreground">
                  {reasonLabels[reason]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pill label="Skip" onPress={onClose} className="mt-3" />
        </View>
      </Tray.Content>
    </Tray>
  );
}
