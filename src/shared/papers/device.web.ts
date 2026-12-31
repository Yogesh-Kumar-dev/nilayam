import { launchImageLibraryAsync } from 'expo-image-picker';

import { toPage } from './shrink';
import { MOST_PAGES, type Picked } from './types';

// The browser is only for development. It has no camera or PDF here, so all three
// ways pick pictures.
export const canPickPdf = true;
export const clearPapers = () => {};

export async function pickPhotos(most = MOST_PAGES): Promise<Picked> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: most,
  });
  if (result.canceled) return { pages: [] };
  return {
    pages: await Promise.all(result.assets.map(async (a) => (await toPage(a.uri)).page)),
  };
}
export const takePhoto = pickPhotos;
export const pickPdf = pickPhotos;
export const sendPages = async (name: string, pages: string[]) => {
  (globalThis as { nilayamSent?: string }).nilayamSent = `${name}, ${pages.length}`;
};
