import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rooms, type RoomName } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';

import { ScreenHeader, type HeaderAction } from './screen-header';

type Props = {
  room: RoomName;
  title: string;
  action?: HeaderAction;
  /** Shown on the wall, above the white sheet. */
  wall?: ReactNode;
  /** Stays at the bottom. */
  footer?: ReactNode;
  /** Off for a screen with a list of its own. */
  scroll?: boolean;
  /** Without the white sheet, so what is inside stands on the wall. */
  bare?: boolean;
  children: ReactNode;
};

/** One focused task: the room's wall on top, a white sheet below, no tabs. */
export function TaskScreen({ room, title, action, wall, footer, scroll = true, bare, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <RoomContext value={rooms[room]}>
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, backgroundColor: rooms[room].accent, paddingTop: insets.top }}
      >
        <ScreenHeader title={title} action={action} />
        {wall}
        <View className={`flex-1 ${bare ? '' : 'overflow-hidden rounded-t-[28px] bg-background'}`}>
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-2.5 px-4 pt-[18px]"
              contentContainerStyle={{ paddingBottom: footer ? 12 : insets.bottom + 24 }}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
        {footer && (
          <View
            className="gap-2.5 bg-background px-4 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom + 8, 20) }}
          >
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </RoomContext>
  );
}
