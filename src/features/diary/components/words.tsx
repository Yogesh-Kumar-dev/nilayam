import { useEffect, useRef, useState } from 'react';
import { TextInput, useWindowDimensions, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';

import { RULE } from '../constants';
import { saveWords } from '../pages';

const LINE = 32;
const LARGEST = 1.4;
const WAIT = 400;

type Props = { day: string; saved: string; /** Ruled even while empty. */ lines: number };

/** What happened, on ruled lines. Kept by itself while it is written. */
export function Words({ day, saved, lines }: Props) {
  const db = useDb();
  const { fontScale } = useWindowDimensions();
  const [text, setText] = useState(saved);
  const [height, setHeight] = useState(0);
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; text: string } | null>(null);

  const keep = () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    saveWords(db, day, waiting.current.text);
    waiting.current = null;
  };
  // Turning the page or going back doesn't wait for the timer.
  useEffect(
    () => () => {
      if (!waiting.current) return;
      clearTimeout(waiting.current.timer);
      saveWords(db, day, waiting.current.text);
      waiting.current = null;
    },
    [db, day],
  );

  const line = LINE * Math.min(fontScale, LARGEST);
  const count = Math.max(lines, Math.ceil((height - 4) / line));
  return (
    <View className="mt-3" style={{ minHeight: count * line }}>
      <View aria-hidden pointerEvents="none" className="absolute inset-x-0 top-0">
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={{ height: line, borderBottomWidth: 1, borderBottomColor: RULE }} />
        ))}
      </View>
      <TextInput
        accessibilityLabel="What happened at home"
        value={text}
        onChangeText={(next) => {
          setText(next);
          if (waiting.current) clearTimeout(waiting.current.timer);
          waiting.current = { text: next, timer: setTimeout(keep, WAIT) };
        }}
        onBlur={keep}
        onContentSizeChange={(e) => setHeight(e.nativeEvent.contentSize.height)}
        placeholder="What happened at home?"
        placeholderTextColor={colors.muted}
        selectionColor={colors.foreground}
        keyboardAppearance="light"
        maxFontSizeMultiplier={LARGEST}
        multiline
        scrollEnabled={false}
        textAlignVertical="top"
        maxLength={4000}
        className="p-0 px-0.5 font-medium text-foreground outline-none"
        style={{
          fontSize: 18,
          lineHeight: LINE,
          minHeight: count * line,
          includeFontPadding: false,
        }}
      />
    </View>
  );
}
