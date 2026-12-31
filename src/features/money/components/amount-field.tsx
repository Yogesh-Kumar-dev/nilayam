import { TextInput, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
};

/** An amount in rupees, big enough to check at a glance. */
export function AmountField({ label, value, onChange, autoFocus }: Props) {
  const { tint } = useRoom();
  return (
    <View className="items-center rounded-[20px] px-4 pb-2 pt-3" style={{ backgroundColor: tint }}>
      <Text aria-hidden className="text-sub text-muted">
        {label}
      </Text>
      <View className="flex-row items-center justify-center">
        <Text
          aria-hidden
          maxFontSizeMultiplier={1.1}
          className="font-display text-[42px] leading-[54px] text-foreground"
        >
          ₹
        </Text>
        <TextInput
          accessibilityLabel={`${label} In rupees`}
          autoFocus={autoFocus}
          value={value}
          onChangeText={(text) => onChange(text.replace(/[^\d.]/g, ''))}
          placeholder="0"
          placeholderTextColor={colors.off}
          selectionColor={colors.foreground}
          keyboardAppearance="light"
          keyboardType="decimal-pad"
          maxFontSizeMultiplier={1.1}
          maxLength={9}
          className="min-w-[60px] font-display text-[42px] leading-[54px] text-foreground outline-none"
          style={{ width: Math.max(1, value.length) * 27 + 12 }}
        />
      </View>
    </View>
  );
}
