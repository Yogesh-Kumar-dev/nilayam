import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { Area } from './crop';
import type { Page, Whole } from './types';

/** Enough to read small print, at about 400 KB a page. */
const LONGEST = 1800;
const THUMB = 260;
const WHOLE = 2400;

async function resized(uri: string, longest: number, compress: number, base64 = true) {
  const whole = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = Math.min(1, longest / Math.max(whole.width, whole.height));
  const small = await ImageManipulator.manipulate(whole)
    .resize({ width: Math.round(whole.width * scale) })
    .renderAsync();
  const saved = await small.saveAsync({
    format: SaveFormat.JPEG,
    compress,
    base64,
  });
  whole.release();
  small.release();
  if (base64 && !saved.base64) throw new Error('The picture could not be read.');
  const { width, height } = saved;
  return { uri: saved.uri, base64: saved.base64 ?? '', width, height };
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

/** The right way up, and large enough to find one person in a group. */
export async function toWhole(uri: string): Promise<Whole> {
  const { base64: _, ...whole } = await resized(uri, WHOLE, 0.9, false);
  return whole;
}

/** Only that part of a photo, as a JPEG for the database. */
export async function cropped(whole: Whole, area: Area, width: number) {
  const part = await ImageManipulator.manipulate(whole.uri)
    .crop(area)
    .resize({ width })
    .renderAsync();
  const saved = await part.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  part.release();
  if (!saved.base64) throw new Error('The picture could not be read.');
  return { base64: saved.base64, leftover: saved.uri };
}
