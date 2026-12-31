import { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { pictureOf } from '../catalogue';

type Props = { thing: { picture: string | null; name: string }; width: number };

/** A thing's drawing. Its name is always beside it, so it isn't spoken. */
export const Picture = memo(function Picture({ thing, width }: Props) {
  return (
    <View aria-hidden pointerEvents="none">
      <SvgXml
        width={width}
        height={width * 0.76}
        xml={`<svg viewBox="0 0 100 76">${pictureOf(thing)}</svg>`}
      />
    </View>
  );
});
