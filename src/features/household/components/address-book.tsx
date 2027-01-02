import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { colors, rooms } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

export const BOOK = ['Contacts', 'Places', 'Days'] as const;
export type Section = (typeof BOOK)[number];

/** Each part has its own colour, on its tab and on its rows. */
export const sectionRooms = { Contacts: rooms.people, Places: rooms.meals, Days: rooms.health };

const TAB = { width: 44, height: 112, gap: 10, top: 24 };
const LINE = 3;

type Props = { value: Section; onChange: (value: Section) => void; children: ReactNode };

/** An open page, with the others behind it by the tabs on its edge. */
export function AddressBook({ value, onChange, children }: Props) {
  return (
    // Out to the edge of the screen, so the page keeps its width.
    <View className="-mr-4 flex-row">
      <View
        className="flex-1 gap-2.5 rounded-l-xl bg-background px-3 pb-3 pt-4"
        style={{
          borderWidth: LINE,
          borderColor: colors.foreground,
          minHeight: BOOK.length * (TAB.height + TAB.gap) + TAB.top * 2,
        }}
      >
        {children}
      </View>
      <View
        accessibilityRole="tablist"
        style={{ width: TAB.width + 4, paddingTop: TAB.top, gap: TAB.gap }}
      >
        {BOOK.map((name) => {
          const on = name === value;
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={name}
              accessibilityState={{ selected: on }}
              onPress={() => onChange(name)}
              className="items-center justify-center rounded-r-[14px] active:opacity-80"
              style={{
                // Over the page's own line, which is gone beside the open one.
                marginLeft: -LINE,
                width: TAB.width + (on ? LINE + 3 : 0),
                height: TAB.height,
                borderWidth: LINE,
                borderLeftWidth: on ? 0 : LINE,
                borderColor: colors.foreground,
                backgroundColor: on ? colors.background : sectionRooms[name].accent,
              }}
            >
              <View
                className="items-center"
                style={{ width: TAB.height, transform: [{ rotate: '90deg' }] }}
              >
                <Text
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  className="font-semibold text-body text-foreground"
                >
                  {name}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
