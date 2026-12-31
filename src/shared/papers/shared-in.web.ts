import { toPage } from './shrink';
import type { Picked } from './types';

// The browser is only for development. `nilayamShared` in the console holds pictures to send.
export async function takeShared(): Promise<Picked | null> {
  const from = globalThis as { nilayamShared?: string[] };
  const uris = from.nilayamShared;
  from.nilayamShared = undefined;
  if (!uris) return null;
  return { pages: await Promise.all(uris.map(async (uri) => (await toPage(uri)).page)) };
}
export const watchShared = (_listener: () => void) => () => {};
