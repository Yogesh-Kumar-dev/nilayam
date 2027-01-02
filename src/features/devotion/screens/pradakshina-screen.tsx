import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, useWindowDimensions, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { feelTap } from '@/shared/lib/touch';
import { useAwake } from '@/shared/lib/use-awake';
import { useToday } from '@/shared/lib/use-today';
import { rooms } from '@/shared/theme/colors';
import { RoomContext, useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Lamp } from '@/shared/ui/lamp';
import { ScreenHeader } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { Counts } from '../components/counts';
import { Temple } from '../components/temple';
import { useTaps } from '../components/use-taps';
import { LAMPS } from '../constants';
import { addRounds, getDaysWalked, getPradakshina, type Pradakshina } from '../pradakshinas';
import { formatCount } from '../readings';

/** So a hand knows without looking. */
const LONG_BUZZ = 450;

export function PradakshinaScreen({ id = 0 }: { id?: number }) {
  const today = useToday();
  return <Today key={`${id}:${today}`} id={id} today={today} />;
}

/** One day of it. A new day starts again from nothing. */
function Today({ id, today }: { id: number; today: string }) {
  const insets = useSafeAreaInsets();
  useAwake();
  const found = useQuery((d) => getPradakshina(d, id, today));
  if (!found) return <Redirect href={{ pathname: '/household', params: { tab: 'devotion' } }} />;
  return (
    <RoomContext value={rooms.devotion}>
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title={found.god}
          action={{
            label: 'Change',
            onPress: () =>
              router.push({ pathname: '/edit-pradakshina', params: { id: String(id) } }),
          }}
        />
        <Walking pradakshina={found} today={today} />
      </View>
    </RoomContext>
  );
}

/** A tap after each round lights the next lamp around the temple. */
function Walking({ pradakshina, today }: { pradakshina: Pradakshina; today: string }) {
  const db = useDb();
  const { tint } = useRoom();
  const { width, height } = useWindowDimensions();
  const bottom = Math.max(useSafeAreaInsets().bottom + 8, 20);
  const { id, temple } = pradakshina;
  // What was there on opening. Taps are added to it here, and saved together.
  const [before] = useState({ count: pradakshina.count, total: pradakshina.total });
  const [taps, setTaps] = useTaps((more) => addRounds(db, id, today, more));
  // Only the last tap, so a slip can be put right and nothing else changed.
  const [canUndo, setCanUndo] = useState(false);
  const count = before.count + taps;
  const lit = count === 0 ? 0 : ((count - 1) % LAMPS) + 1;

  const ring = Math.max(240, Math.min(width - 32, height - 440, 380));
  const lamp = ring * 0.13;
  const around = (ring - lamp) / 2;

  const one = () => {
    setTaps(taps + 1);
    setCanUndo(true);
    if ((count + 1) % LAMPS === 0) Vibration.vibrate(LONG_BUZZ);
    else feelTap();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Count one round. ${formatCount(count)} today`}
        onPress={one}
        className="flex-1 items-center justify-evenly gap-3 px-4 active:opacity-80"
      >
        {temple && <Text className="text-center text-title text-muted">{temple}</Text>}
        <View style={{ width: ring, height: ring }} className="items-center justify-center">
          <View
            className="absolute"
            style={{
              width: ring - lamp * 0.3,
              height: ring - lamp * 0.3,
              borderRadius: ring,
              borderWidth: lamp * 0.75,
              borderColor: tint,
            }}
          />
          {Array.from({ length: LAMPS }, (_, i) => {
            const turn = (2 * Math.PI * i) / LAMPS;
            return (
              <View
                key={i}
                className="absolute"
                style={{
                  left: around + around * Math.sin(turn),
                  top: around - around * Math.cos(turn),
                }}
              >
                <Lamp on={i < lit} size={lamp} />
              </View>
            );
          })}
          <Temple on={count > 0} size={ring * 0.25} />
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1}
            numberOfLines={1}
            adjustsFontSizeToFit
            className="px-16 font-display text-foreground"
            style={{ fontSize: ring * 0.2, lineHeight: ring * 0.23 }}
          >
            {formatCount(count)}
          </Text>
        </View>
        <Text className="text-center text-body text-muted">
          Tap anywhere after each round. It buzzes longer at every {LAMPS}.
        </Text>
      </Pressable>
      <View className="gap-2.5 px-4 pt-3" style={{ paddingBottom: bottom }}>
        <Button
          label="Undo the last tap"
          size="small"
          disabled={!canUndo}
          onPress={() => {
            setTaps(taps - 1);
            setCanUndo(false);
          }}
          className="self-center"
        />
        <Counts
          getDays={(d, most) => getDaysWalked(d, id, most)}
          today={today}
          count={count}
          total={before.total + taps}
        />
      </View>
    </>
  );
}
