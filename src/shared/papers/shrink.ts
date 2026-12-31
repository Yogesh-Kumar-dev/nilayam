import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { Page } from './types';

/** Enough to read small print, at about 400 KB a page. */
const LONGEST = 1800;
const THUMB = 260;

async function resized(uri: string, longest: number, compress: number) {
  const whole = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = Math.min(1, longest / Math.max(whole.width, whole.height));
  const small = await ImageManipulator.manipulate(whole)
    .resize({ width: Math.round(whole.width * scale) })
    .renderAsync();
  const saved = await small.saveAsync({
    format: SaveFormat.JPEG,
    compress,
    base64: true,
  });
  whole.release();
  small.release();
  if (!saved.base64) throw new Error('The picture could not be read.');
  return { uri: saved.uri, base64: saved.base64 };
}

/** The files it leaves behind are the caller's to delete. */
export async function toPage(uri: string): Promise<{ page: Page; leftovers: string[] }> {
  const full = await resized(uri, LONGEST, 0.72);
  const thumb = await resized(full.uri, THUMB, 0.6);
  return {
    page: { data: full.base64, thumb: thumb.base64 },
    leftovers: [full.uri, thumb.uri],
  };
}
