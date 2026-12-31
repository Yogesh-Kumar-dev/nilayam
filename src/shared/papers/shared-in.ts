import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { AppState } from 'react-native';

import { readFiles } from './device';
import type { Picked } from './types';

/** What another app sent, once. Null when there is nothing new. */
export async function takeShared(): Promise<Picked | null> {
  const files = getSharedPayloads().filter(
    (p) => p.shareType === 'image' || p.shareType === 'file',
  );
  if (files.length === 0) return null;
  try {
    return await readFiles(
      files.map((f) => ({ uri: f.value, pdf: f.mimeType === 'application/pdf' })),
    );
  } catch {
    return { pages: [], problem: 'failed' };
  } finally {
    clearSharedPayloads();
  }
}

/** Sent while this screen was already open. */
export function watchShared(listener: () => void) {
  const subscription = AppState.addEventListener(
    'change',
    (state) => state === 'active' && getSharedPayloads().length > 0 && listener(),
  );
  return () => subscription.remove();
}
