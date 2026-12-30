import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colors } from '@/shared/theme/colors';

import { Tray } from './reacticx/tray';
import { Text } from './text';

const palette = {
  surface: colors.background,
  border: colors.background,
  handle: colors.faint,
  text: colors.foreground,
  mutedText: colors.muted,
  backdrop: colors.scrim,
};

type Props = { open: boolean; onClose: () => void; title: string; text?: string; children: ReactNode };

/** A panel that slides up over the screen. */
export function Sheet({ open, onClose, title, text, children }: Props) {
  return (
    <Tray open={open} onOpenChange={(next) => !next && onClose()} theme="light" palette={palette}>
      <Tray.Content>
        <View className="gap-2.5 px-4 pb-4 pt-3">
          <Text
            accessibilityRole="header"
            className="text-center font-display text-heading text-foreground"
          >
            {title}
          </Text>
          {text && <Text className="mb-1 text-center text-body text-muted">{text}</Text>}
          {children}
        </View>
      </Tray.Content>
    </Tray>
  );
}
