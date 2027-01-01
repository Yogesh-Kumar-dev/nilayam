import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import { sendPages } from '@/shared/papers/device';

/** The browser is only for development, and can't take the picture. */
export const sendPicture = (_view: RefObject<ComponentRef<typeof View> | null>, name: string) => sendPages(name, ['']);
