import { Pressable, TextInput } from 'react-native';

import { colors } from '@/shared/theme/colors';

import { Icon } from './icon';
import { Tile } from './tile';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

/** Finds something in a long list as it is typed. */
export function SearchField({ label, value, onChange, className = '' }: Props) {
  return (
    <Tile className={`min-h-[50px] flex-row items-center gap-2.5 pl-3.5 pr-1 ${className}`}>
      <Icon name="search" size={20} color={colors.muted} />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.foreground}
        keyboardAppearance="light"
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        maxLength={40}
        className="min-h-11 flex-1 py-2 font-regular text-title text-foreground outline-none"
      />
      {value !== '' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChange('')}
          className="h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Icon name="close" size={18} />
        </Pressable>
      )}
    </Tile>
  );
}
