import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, View } from 'react-native';

import type { Area, View as CropView } from '@/shared/papers/crop';
import { Cropper } from '@/shared/papers/cropper';
import { crop, forget, pickWhole, takeWhole } from '@/shared/papers/device';
import type { Whole } from '@/shared/papers/types';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

/** Sharp enough for the largest face, and still small to keep. */
const WIDTH = 320;

type Props = {
  has: boolean;
  onChange: (photo: string | null) => void;
  /** What it looks like now. */
  children: React.ReactNode;
};

/** A photo of one person, cropped from any photo they are in. */
export function FacePhotoField({ has, onChange, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Kept until the form closes, so the crop can be changed without picking again.
  const [photo, setPhoto] = useState<Whole | null>(null);
  const [view, setView] = useState<CropView | null>(null);
  const [open, setOpen] = useState(false);
  const files = useRef<string[]>([]);
  useEffect(() => {
    const mine = files.current;
    return () => mine.forEach(forget);
  }, []);

  const add = async (pick: typeof pickWhole) => {
    Keyboard.dismiss();
    setProblem(null);
    setBusy(true);
    try {
      const picked = await pick();
      if (picked === 'camera') {
        setProblem('Nilayam can’t use the camera. Pick a photo instead.');
      } else if (picked) {
        files.current.push(picked.uri);
        setPhoto(picked);
        setView(null);
        setFailed(false);
        setOpen(true);
      }
    } catch {
      setProblem('That couldn’t be read. Try another one.');
    }
    setBusy(false);
  };
  const use = async (area: Area, chosen: CropView) => {
    if (!photo) return;
    setBusy(true);
    setFailed(false);
    try {
      onChange(await crop(photo, area, WIDTH));
      setView(chosen);
      setOpen(false);
    } catch {
      setFailed(true);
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
            onPress={() => add(takeWhole)}
          />
          <Button label="Pick one" size="small" disabled={busy} onPress={() => add(pickWhole)} />
          {has && photo && (
            <Button label="Adjust" size="small" disabled={busy} onPress={() => setOpen(true)} />
          )}
          {has && (
            <Button label="Remove" size="small" disabled={busy} onPress={() => onChange(null)} />
          )}
        </View>
      </View>
      {problem && <Text className="font-semibold text-sub text-alert">{problem}</Text>}
      {open && photo && (
        <Cropper
          key={photo.uri}
          photo={photo}
          busy={busy}
          problem={failed}
          start={view}
          onCancel={() => setOpen(false)}
          onDone={use}
        />
      )}
    </View>
  );
}
