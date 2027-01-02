import { Redirect, router } from 'expo-router';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { PhotoField } from '@/features/family/components/photo-field';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, dayOfMonth, formatMonth, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { useTyping } from '@/shared/lib/use-typing';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { FactRow } from '../components/fact-row';
import { Words } from '../components/words';
import { COVER, PAPER, RIBBON } from '../constants';
import { getFacts } from '../facts';
import { getPage, getPhoto, savePhoto } from '../pages';

const turnTo = (day: string) => router.setParams({ day });

/** The house diary, open at a day. */
export function DiaryScreen({ day }: { day?: string }) {
  const today = useToday();
  const typing = useTyping();
  const { bottom } = useSafeAreaInsets();
  const at = day ?? today;
  // Nothing has happened yet on a day to come.
  if (at > today) return <Redirect href="/diary" />;
  return (
    <TaskScreen
      room="hall"
      title="House diary"
      bare
      scroll={false}
      action={{ label: 'Find', onPress: () => router.push('/diary-find') }}
    >
      <View
        className="mx-3 mt-1 flex-1 rounded-l-[10px] rounded-r-[18px] border-[2.5px] border-foreground py-2.5 pl-[18px] pr-3"
        style={{ backgroundColor: COVER }}
      >
        <View
          className="flex-1 overflow-hidden rounded-l-[3px] rounded-r-[11px]"
          style={{ backgroundColor: PAPER }}
        >
          <Sheet key={at} day={at} today={today} />
        </View>
        <View aria-hidden pointerEvents="none" className="absolute right-7 top-[-2px]">
          <Svg width={22} height={58} viewBox="0 0 22 58">
            <Path
              d="M1 0H21V56L11 46 1 56Z"
              fill={RIBBON}
              stroke={colors.foreground}
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      </View>
      {/* The keyboard needs that room. */}
      {!typing && (
        <View
          className="flex-row gap-2 px-3 pt-4"
          style={{ paddingBottom: Math.max(bottom + 8, 20) }}
        >
          <Turn icon="back" label="The day before" onPress={() => turnTo(addDays(at, -1))} />
          <Button
            label="Pick a day"
            main
            className="flex-1"
            onPress={() => router.push({ pathname: '/diary-days', params: { day: at } })}
          />
          <Turn
            icon="forward"
            label="The day after"
            onPress={at < today ? () => turnTo(addDays(at, 1)) : undefined}
          />
        </View>
      )}
    </TaskScreen>
  );
}

type TurnProps = { icon: 'back' | 'forward'; label: string; onPress?: () => void };
const Turn = ({ icon, label, onPress }: TurnProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !onPress }}
    disabled={!onPress}
    onPress={onPress}
    style={{ backgroundColor: colors.glass }}
    className={`min-h-[54px] w-[62px] items-center justify-center rounded-2xl active:opacity-70 ${onPress ? '' : 'opacity-40'}`}
  >
    <Icon name={icon} size={26} />
  </Pressable>
);

/** One day: what was written first, then what is already known. */
function Sheet({ day, today }: { day: string; today: string }) {
  const db = useDb();
  const { page, photo, facts } = useQuery((d) => ({
    page: getPage(d, day),
    photo: getPhoto(d, day),
    facts: getFacts(d, day, day, today),
  }));
  const now = day === today;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20 }}
    >
      <View accessible accessibilityRole="header" className="flex-row items-center gap-3.5 pr-10">
        <Text
          maxFontSizeMultiplier={1.2}
          className="font-display text-[60px] leading-[66px] text-foreground"
        >
          {dayOfMonth(day)}
        </Text>
        <View className="flex-1">
          <Text className="font-semibold text-title text-foreground">
            {WEEKDAYS[weekdayOf(day)]}
          </Text>
          <Text className="text-body text-muted">{formatMonth(day)}</Text>
        </View>
      </View>
      <Words day={day} saved={page?.words ?? ''} lines={now || page?.words ? 4 : 2} />
      <View className="pt-4">
        {photo ? (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Photo of that day"
            accessibilityHint="Opens it"
            onPress={() => router.push({ pathname: '/diary-photo', params: { day } })}
            className="ml-1 self-start rounded border-2 border-foreground bg-background p-2 pb-5 active:opacity-80"
            style={{ transform: [{ rotate: '-2deg' }] }}
          >
            <Image
              source={{ uri: `data:image/jpeg;base64,${photo}` }}
              style={{ width: 200, height: 140 }}
              resizeMode="cover"
            />
          </Pressable>
        ) : (
          <PhotoField has={false} onChange={(next) => next && savePhoto(db, day, next)}>
            {null}
          </PhotoField>
        )}
      </View>
      <Text className="pt-5 font-semibold text-sub text-muted">
        {facts.length === 0
          ? now
            ? 'Nothing else is known about today yet.'
            : 'Nothing else is known about that day.'
          : now
            ? 'Today at home so far'
            : 'Also that day'}
      </Text>
      {facts.map((f) => (
        <FactRow key={f.key} fact={f} />
      ))}
    </ScrollView>
  );
}
