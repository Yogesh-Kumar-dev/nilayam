import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

import { Line } from './paper';

type Props = { onWrite: (text: string) => void; autoFocus?: boolean; tall?: boolean };

/** The next empty line. The keyboard stays, so several can be written one after another. */
export function WriteLine({ onWrite, autoFocus, tall }: Props) {
  const [typed, setTyped] = useState('');
  const write = () => {
    onWrite(typed);
    setTyped('');
  };
  return (
    <Line tall={tall}>
      <TextInput
        accessibilityLabel="Next thing to buy"
        autoFocus={autoFocus}
        value={typed}
        onChangeText={setTyped}
        onSubmitEditing={write}
        submitBehavior="submit"
        returnKeyType="next"
        placeholder="Write the next thing"
        placeholderTextColor={colors.muted}
        selectionColor={colors.foreground}
        keyboardAppearance="light"
        maxLength={80}
        className="min-h-12 flex-1 py-2 pl-4 font-semibold text-title text-foreground outline-none"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add it to the note"
        disabled={!typed.trim()}
        onPress={write}
        className={`min-h-12 justify-center px-4 active:opacity-60 ${typed.trim() ? '' : 'opacity-40'}`}
      >
        <Text className="font-bold text-body text-foreground">Add</Text>
      </Pressable>
    </Line>
  );
}
