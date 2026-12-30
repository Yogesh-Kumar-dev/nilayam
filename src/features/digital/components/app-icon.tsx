import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';
import { getIcon } from '@/shared/usage/device';
import type { PhoneApp } from '@/shared/usage/types';

// Kept while Nilayam is open, so scrolling doesn't read them again.
const icons = new Map<string, string | null>();

type Props = PhoneApp & {
  size?: number;
  /** On a coloured wall, where the letter needs a white tile to be seen. */
  onWall?: boolean;
};

/** The app's own icon, or its first letter until that arrives. */
export function AppIcon({ app, name, size = 46, onWall }: Props) {
  const { accent } = useRoom();
  const [uri, setUri] = useState(() => icons.get(app) ?? null);

  useEffect(() => {
    if (icons.has(app)) return;
    let active = true;
    getIcon(app)
      .then((icon) => {
        icons.set(app, icon);
        if (active) setUri(icon);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [app]);

  if (uri) return <Image aria-hidden source={{ uri }} style={{ width: size, height: size }} />;
  return (
    <View
      aria-hidden
      style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: onWall ? colors.background : accent }}
      className="items-center justify-center"
    >
      <Text
        maxFontSizeMultiplier={1}
        className="font-display text-foreground"
        style={{ fontSize: size * 0.45, lineHeight: size * 0.6 }}
      >
        {name.slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}
