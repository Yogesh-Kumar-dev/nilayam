import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { sendPages } from '@/shared/papers/device';

/**
 * Opens the phone's share menu with a picture of what is drawn in `view`, which needs
 * `collapsable={false}`. The file is cleared like a paper's.
 */
export async function sendPicture(view: RefObject<ComponentRef<typeof View> | null>, name: string) {
  const picture = await captureRef(view, { format: 'jpg', quality: 0.95, result: 'base64' });
  await sendPages(name, [picture]);
}
