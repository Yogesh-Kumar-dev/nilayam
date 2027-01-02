import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { callFamily, getFamilyName } from '@/features/family/family-name';
import { getFamily } from '@/features/family/people';
import { WaterCard } from '@/features/health/components/water-card';
import { MealPlate } from '@/features/meals/components/meal-plate';
import { OffPlate } from '@/features/meals/components/off-plate';
import { describeOff } from '@/features/meals/labels';
import { describeMeal, getNames } from '@/features/meals/plan/describe';
import { getReminderSettings } from '@/features/reminders/settings';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay, formatTime, minuteOf, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useMinute } from '@/shared/lib/use-minute';
import { rooms, type RoomName } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Icon, type IconName } from '@/shared/ui/icon';
import { SettingsButton } from '@/shared/ui/rooms/settings-button';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { HallScene } from './hall-scene';
import { describeAway, getHall, greetingAt, isQuiet, type NextMeal, type Soon } from './today';

/** What is late or due changes slowly, so it is worked out this often. */
const EVERY = 5 * 60_000;
const FEW = 3;

/** The hall. Where the app opens, with what needs someone today from every room. */
export function HallScreen() {
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = useMinute();
  const { family, deity, you } = useQuery((d) => ({
    family: getFamilyName(d),
    deity: getReminderSettings(d).deity,
    you: getFamily(d).you?.name,
  }));
  const [past, setPast] = useState(false);
  const [all, setAll] = useState(false);
  const today = dayKey(new Date(now));
  const greeting = greetingAt(minuteOf(now));
  return (
    <RoomContext value={rooms.hall}>
      <View className="flex-1 bg-background">
        <ScrollView
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => setPast(e.nativeEvent.contentOffset.y > 8)}
        >
          <HallScene
            name={family && callFamily(family)}
            deity={deity}
            width={width}
            top={top}
          />
          <SettingsButton top={top + 8} />
          <View className="gap-2.5 px-4 pb-6 pt-3">
            <View className="px-1 pb-1">
              <Text
                accessibilityRole="header"
                className="font-display text-heading text-foreground"
              >
                {you && you !== 'You' ? `${greeting}, ${you}` : greeting}
              </Text>
              <Text className="text-body text-muted">
                {WEEKDAYS[weekdayOf(today)]}, {formatDay(today)}
              </Text>
            </View>
            <Waiting
              key={Math.floor(now / EVERY)}
              now={now}
              today={today}
              all={all}
              onAll={() => setAll(true)}
            />
          </View>
        </ScrollView>
        {/* So the list doesn't run under the clock. */}
        {past && (
          <View
            pointerEvents="none"
            className="absolute inset-x-0 top-0"
            style={{ height: top, backgroundColor: rooms.hall.accent }}
          />
        )}
      </View>
    </RoomContext>
  );
}

type WaitingProps = { now: number; today: string; all: boolean; onAll: () => void };

function Waiting({ now, today, all, onAll }: WaitingProps) {
  const hall = useQuery((d) => getHall(d, now));
  const { meal, send, medicines, chores, water, shopping, soon } = hall;
  const visit = (href: '/health' | '/household', tab?: string) =>
    // A new `from` each time, so the room opens at that part again.
    router.navigate({
      pathname: href,
      params: { from: `hall:${Date.now()}`, ...(tab && { tab }) },
    });
  const dueNow = soon.filter((s) => s.days <= 0);
  const later = soon.filter((s) => s.days > 0);
  const shown = all ? later : later.slice(0, FEW);
  return (
    <>
      {meal === 'none' ? (
        <Item
          room="meals"
          icon="meals"
          title="Plan your week’s meals"
          line="Nothing is planned yet"
          onPress={() => router.navigate('/meals')}
        />
      ) : (
        meal && <MealItem meal={meal} />
      )}
      {send && (
        <Button
          label="Send today’s meals"
          icon="send"
          main
          onPress={() => router.push('/send-meals')}
        />
      )}
      {medicines && (
        <Item
          room="health"
          icon="health"
          title={
            medicines.now
              ? `${medicines.count} ${medicines.count === 1 ? 'medicine' : 'medicines'} to take`
              : `Medicine at ${formatTime(medicines.minute)}`
          }
          line={
            medicines.now
              ? `From ${formatTime(medicines.minute)}`
              : `${medicines.count} to take then`
          }
          strong={medicines.now}
          onPress={() => visit('/health')}
        />
      )}
      {chores.slice(0, FEW).map((c) => (
        <Item
          key={c.id}
          room="household"
          icon="check"
          title={c.name}
          line={
            c.state === 'doing'
              ? 'Started'
              : c.day === today
                ? `Today at ${formatTime(c.minuteOfDay)}`
                : `Waiting since ${formatDay(c.day)}`
          }
          onPress={() => visit('/household', 'chores')}
        />
      ))}
      {chores.length > FEW && (
        <LinkRow
          label="More chores"
          detail={String(chores.length - FEW)}
          onPress={() => visit('/household', 'chores')}
        />
      )}
      {shopping.map((s) => (
        <Item
          key={`${s.state}:${s.id}`}
          room="household"
          icon="basket"
          title={s.title}
          line={s.line}
          strong={s.state === 'out'}
          onPress={() =>
            s.id === null
              ? visit('/household', 'shopping')
              : router.push({ pathname: '/shopping-note', params: { id: String(s.id) } })
          }
        />
      ))}
      {dueNow.map((s) => (
        <SoonItem key={s.key} soon={s} today={today} />
      ))}
      {water && (
        <RoomContext value={rooms.health}>
          <WaterCard today={today} />
        </RoomContext>
      )}
      {later.length > 0 && <GroupTitle label="Coming up" />}
      {shown.map((s) => (
        <SoonItem key={s.key} soon={s} today={today} />
      ))}
      {later.length > shown.length && (
        <LinkRow
          label="Show the rest"
          detail={String(later.length - shown.length)}
          onPress={onAll}
        />
      )}
      {isQuiet(hall) && (
        <View className="items-center px-6 py-5">
          <Text className="font-display text-heading text-foreground">All quiet at home</Text>
          <Text className="text-center text-body text-muted">Nothing is waiting for you.</Text>
        </View>
      )}
    </>
  );
}

function MealItem({ meal: { week, place, tomorrow, allergies } }: { meal: NextMeal }) {
  const names = useQuery(getNames);
  const { meal, off, slot, weekday } = place;
  const when = `${tomorrow ? `Tomorrow’s ${slot.name.toLowerCase()}` : slot.name}, ${formatTime(slot.minuteOfDay)}`;
  const text = meal && describeMeal(meal, names);
  const instead = off && describeOff(off);
  return (
    <RoomContext value={rooms.meals}>
      <Tile
        accessibilityHint="Opens this meal"
        onPress={() =>
          router.push({
            pathname: '/edit-meal',
            params: { week, day: String(weekday), slot: slot.id },
          })
        }
        className="flex-row items-center gap-3.5 rounded-3xl p-3.5"
      >
        {meal ? (
          <MealPlate meal={meal} size={84} upTo={116} />
        ) : off ? (
          <OffPlate size={84} />
        ) : (
          <View className="h-[84px] w-[84px] rounded-full border-2 border-dashed border-faint" />
        )}
        <View className="flex-1">
          <Text className="text-sub text-foreground">{when}</Text>
          <Text className="font-display text-heading text-foreground">
            {text?.title ?? instead?.title ?? 'Not decided yet'}
          </Text>
          {text?.other ? (
            <Text className="font-semibold text-body text-foreground">{text.other}</Text>
          ) : null}
          <Text className="text-sub text-muted">
            {text?.detail ?? (instead ? instead.detail : 'Tap to choose')}
          </Text>
          {allergies.map((a) => (
            <Text key={a} className="font-semibold text-sub text-alert">
              {a}
            </Text>
          ))}
        </View>
      </Tile>
    </RoomContext>
  );
}

function SoonItem({ soon, today }: { soon: Soon; today: string }) {
  const { room, icon, title, line, days, href } = soon;
  return (
    <Item
      room={room}
      icon={icon}
      title={title}
      line={line}
      side={describeAway(days, today)}
      strong={days <= 0}
      onPress={() => router.push(href as Href)}
    />
  );
}

type ItemProps = {
  room: RoomName;
  icon: IconName;
  title: string;
  line: string;
  /** Such as "Tomorrow". */
  side?: string;
  strong?: boolean;
  onPress: () => void;
};

/** In the colour of the room it comes from, and leads there. */
function Item({ room, icon, title, line, side, strong, onPress }: ItemProps): ReactNode {
  return (
    <RoomContext value={rooms[room]}>
      <Tile
        accessibilityLabel={[title, line, side].filter(Boolean).join(', ')}
        onPress={onPress}
        className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
      >
        <View
          aria-hidden
          className="h-[50px] w-[44px] items-center justify-center rounded-b-lg rounded-t-[22px] pt-1"
          style={{ backgroundColor: rooms[room].accent }}
        >
          <Icon name={icon} size={24} />
        </View>
        <Lines title={title} lines={[line]} />
        {side && (
          <Text className={`text-sub ${strong ? 'font-semibold text-foreground' : 'text-muted'}`}>
            {side}
          </Text>
        )}
        {!side && <Icon name="forward" size={18} />}
      </Tile>
    </RoomContext>
  );
}
