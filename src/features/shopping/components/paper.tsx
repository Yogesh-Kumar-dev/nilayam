import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

import { countThings, stampOf, titleOf, type Note } from '../notes';

export const PAPER = '#FFFBEC';
export const RULE = '#BFD6EA';
const BINDING = '#E58A7B';

type Props = { children: ReactNode; /** Small, in a pile with others. */ small?: boolean };

/** A sheet torn from a pad, bound at the top. */
export const Paper = ({ children, small }: Props) => (
  <View
    className={`overflow-hidden rounded-b-2xl rounded-t-md border-foreground ${small ? 'border-2' : 'border-[2.5px]'}`}
    style={{ backgroundColor: PAPER }}
  >
    <View
      aria-hidden
      className={`flex-row items-center justify-around border-b-2 border-foreground px-4 ${small ? 'h-3.5' : 'h-[22px]'}`}
      style={{ backgroundColor: BINDING }}
    >
      {!small &&
        Array.from({ length: 8 }, (_, i) => (
          <View
            key={i}
            className="h-2.5 w-2.5 rounded-full border-2 border-foreground bg-background"
          />
        ))}
    </View>
    {children}
  </View>
);

/** A ruled line to write on. */
export const Line = ({ children, tall }: { children: ReactNode; tall?: boolean }) => (
  <View
    className={`flex-row items-center border-t ${tall ? 'min-h-[60px]' : 'min-h-12'}`}
    style={{ borderColor: RULE }}
  >
    {children}
  </View>
);

const SHOWN = 4;

/** One note in a pile, with its first few lines. */
export function NoteCard({
  note,
  line,
  onPress,
}: {
  note: Note;
  line?: string;
  onPress: () => void;
}) {
  const title = titleOf(note);
  const about = line ?? countThings(note.items.length);
  const more = note.items.length - SHOWN;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${about}`}
      accessibilityHint="Opens this note"
      onPress={onPress}
      className="active:opacity-70"
    >
      <Paper small>
        <View className="px-3 pb-1.5 pt-2">
          <Text className="font-display text-title text-foreground">{title}</Text>
          {note.name !== '' && <Text className="text-fine text-muted">{stampOf(note)}</Text>}
          <Text className="text-fine text-muted">{about}</Text>
        </View>
        {note.items.slice(0, more === 1 ? SHOWN + 1 : SHOWN).map((i) => (
          <View key={i.id} className="border-t px-3 py-1" style={{ borderColor: RULE }}>
            <Text
              numberOfLines={1}
              className={`text-sub ${i.got ? 'text-muted line-through' : 'text-foreground'}`}
            >
              {i.name}
            </Text>
          </View>
        ))}
        <View className="min-h-7 border-t px-3 py-1" style={{ borderColor: RULE }}>
          {more > 1 && <Text className="text-fine text-muted">and {more} more</Text>}
        </View>
      </Paper>
    </Pressable>
  );
}

/** Two to a row, each as tall as it needs. */
export const Pile = ({ children }: { children: ReactNode[] }) => (
  <View className="flex-row gap-2.5">
    {[0, 1].map((side) => (
      <View key={side} className="flex-1 gap-2.5">
        {children.filter((_, i) => i % 2 === side)}
      </View>
    ))}
  </View>
);

/** Crossed-off ones are quieter, but can still be read. */
export const inkOf = (got: boolean) => (got ? colors.muted : colors.foreground);
