import { useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, ScrollView, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';
import { Way } from '@/shared/ui/way';

import { canPickPdf, pickPdf, pickPhotos, takePhoto } from './device';
import { toImage, type Page, type Picked, type PickProblem } from './types';

const problems: Record<PickProblem, string> = {
  camera: 'Nilayam can’t use the camera. Allow it in your phone’s settings, or pick a photo.',
  password: 'That PDF has its own password. Save a copy without one, or photograph it.',
  failed: 'That couldn’t be read. Try another file.',
};

type Props<P extends { thumb: string }> = {
  pages: readonly (P | Page)[];
  onChange: (pages: (P | Page)[]) => void;
  /** While a photo or a PDF is being read, so saving can wait. */
  onBusy: (busy: boolean) => void;
  most: number;
  /** Said once there is no room for more. */
  full: string;
  /** Runs the camera or a picker, for a screen that locks when it is left. */
  around?: (pick: () => Promise<Picked>) => Promise<Picked>;
};

/** Pages from the camera, the gallery or a PDF. */
export function PagePicker<P extends { thumb: string }>({
  pages,
  onChange,
  onBusy,
  most,
  full,
  around = (pick) => pick(),
}: Props<P>) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PickProblem | null>(null);
  const left = most - pages.length;

  const add = async (pick: (most: number) => Promise<Picked>) => {
    const turn = (on: boolean) => {
      setBusy(on);
      onBusy(on);
    };
    Keyboard.dismiss();
    setProblem(null);
    turn(true);
    try {
      const picked = await around(() => pick(left));
      onChange([...pages, ...picked.pages].slice(0, most));
      setProblem(picked.problem ?? null);
    } catch {
      setProblem('failed');
    }
    turn(false);
  };

  return (
    <>
      {left > 0 ? (
        <View className="flex-row gap-2">
          <Way icon="camera" label="Take a photo" disabled={busy} onPress={() => add(takePhoto)} />
          <Way icon="picture" label="Pick photos" disabled={busy} onPress={() => add(pickPhotos)} />
          {canPickPdf && (
            <Way icon="document" label="Pick a PDF" disabled={busy} onPress={() => add(pickPdf)} />
          )}
        </View>
      ) : (
        <Text className="px-1 text-sub text-muted">{full}</Text>
      )}
      {problem && (
        <Text
          accessibilityLiveRegion="assertive"
          className="px-1 font-semibold text-sub text-alert"
        >
          {problems[problem]}
        </Text>
      )}
      {(pages.length > 0 || busy) && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-3"
        >
          {pages.map((page, i) => (
            <PageTile
              key={`${i}:${page.thumb.length}`}
              thumb={page.thumb}
              number={i + 1}
              // One that is still being read would come back after this.
              onRemove={busy ? undefined : () => onChange(pages.filter((_, j) => j !== i))}
            />
          ))}
          {busy && (
            <View className="h-[140px] w-[104px] items-center justify-center">
              <ActivityIndicator accessibilityLabel="Reading it" color={colors.foreground} />
            </View>
          )}
        </ScrollView>
      )}
    </>
  );
}

function PageTile({
  thumb,
  number,
  onRemove,
}: {
  thumb: string;
  number: number;
  onRemove?: () => void;
}) {
  const { tint } = useRoom();
  return (
    <View className="items-center gap-1">
      <Image
        accessibilityLabel={`Page ${number}`}
        source={toImage(thumb)}
        resizeMode="contain"
        style={{
          width: 104,
          height: 140,
          borderRadius: 12,
          backgroundColor: tint,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove page ${number}`}
        disabled={!onRemove}
        onPress={onRemove}
        className="min-h-11 justify-center px-3 active:opacity-60"
      >
        <Text className="font-semibold text-sub text-foreground">Remove</Text>
      </Pressable>
    </View>
  );
}
