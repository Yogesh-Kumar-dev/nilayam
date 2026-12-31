import { useState } from 'react';
import { ActivityIndicator, Keyboard, View } from 'react-native';

import { pickPhotos, takePhoto } from '@/shared/papers/device';
import type { Page, Picked } from '@/shared/papers/types';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

type Props = {
  has: boolean;
  onChange: (photo: Page | null) => void;
  /** What it looks like now. */
  children: React.ReactNode;
};

/** One photo, from the camera or the gallery. */
export function PhotoField({ has, onChange, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const add = async (pick: (most: number) => Promise<Picked>) => {
    Keyboard.dismiss();
    setProblem(null);
    setBusy(true);
    try {
      const picked = await pick(1);
      if (picked.pages[0]) onChange(picked.pages[0]);
      if (picked.problem) setProblem('Nilayam can’t use the camera. Pick a photo instead.');
    } catch {
      setProblem('That couldn’t be read. Try another one.');
    }
    setBusy(false);
  };
  return (
    <View className="gap-1.5">
      <View className="flex-row items-center gap-4">
        {busy ? (
          <ActivityIndicator accessibilityLabel="Reading it" color={colors.foreground} />
        ) : (
          children
        )}
        <View className="flex-1 flex-row flex-wrap gap-2">
          <Button
            label="Take a photo"
            size="small"
            disabled={busy}
            onPress={() => add(takePhoto)}
          />
          <Button label="Pick one" size="small" disabled={busy} onPress={() => add(pickPhotos)} />
          {has && (
            <Button label="Remove" size="small" disabled={busy} onPress={() => onChange(null)} />
          )}
        </View>
      </View>
      {problem && <Text className="font-semibold text-sub text-alert">{problem}</Text>}
    </View>
  );
}
