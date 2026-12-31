import { requireOptionalNativeModule } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerResult,
} from 'expo-image-picker';
import { shareAsync } from 'expo-sharing';

import type { Area } from './crop';
import { cropped, toPage, toWhole } from './shrink';
import { MOST_PAGES, type Page, type Picked, type Whole } from './types';

// Our own module, in `modules/pdf`.
const pdf = requireOptionalNativeModule<{
  toImages(uri: string, folder: string, longest: number, most: number): Promise<number>;
  fromImages(images: string[], target: string): Promise<void>;
}>('NilayamPdf');

const PDF_LONGEST = 1800;
export const canPickPdf = pdf !== null;

/** Pages are only ever outside the encrypted database in here, and not for long. */
const folder = () => new Directory(Paths.cache, 'papers');
const pathOf = (file: File) => decodeURIComponent(file.uri.replace('file://', ''));

/** Clears what was left from the last time. */
export function clearPapers() {
  const old = folder();
  if (old.exists) old.delete();
}
function freshFolder() {
  clearPapers();
  const fresh = folder();
  fresh.create({ intermediates: true });
  return fresh;
}

export const forget = (uri: string) => {
  // Only our own copies. A picture picked from the gallery stays there.
  if (!uri.startsWith(Paths.cache.uri)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
};

async function toPages(uris: string[]): Promise<Page[]> {
  const pages: Page[] = [];
  for (const uri of uris) {
    const { page, leftovers } = await toPage(uri);
    pages.push(page);
    [uri, ...leftovers].forEach(forget);
  }
  return pages;
}

const read = async (result: ImagePickerResult): Promise<Picked> => ({
  pages: result.canceled ? [] : await toPages(result.assets.map((a) => a.uri)),
});

export async function takePhoto(): Promise<Picked> {
  if (!(await requestCameraPermissionsAsync()).granted) return { pages: [], problem: 'camera' };
  return read(await launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 }));
}

export const pickPhotos = async (most = MOST_PAGES): Promise<Picked> =>
  read(
    await launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: most,
      orderedSelection: true,
      quality: 1,
    }),
  );

const readWhole = async (result: ImagePickerResult): Promise<Whole | null> => {
  const uri = result.assets?.[0]?.uri;
  if (!uri) return null;
  const whole = await toWhole(uri);
  forget(uri);
  return whole;
};

/** One photo to crop. Null when the person changed their mind. */
export async function takeWhole(): Promise<Whole | 'camera' | null> {
  if (!(await requestCameraPermissionsAsync()).granted) return 'camera';
  return readWhole(await launchCameraAsync({ mediaTypes: ['images'], quality: 1 }));
}
export const pickWhole = async (): Promise<Whole | 'camera' | null> =>
  readWhole(await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }));

export async function crop(whole: Whole, area: Area, width: number): Promise<string> {
  const { base64, leftover } = await cropped(whole, area, width);
  forget(leftover);
  return base64;
}

export async function pickPdf(most = MOST_PAGES): Promise<Picked> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/pdf'] });
  return picked.canceled ? { pages: [] } : readPdf(picked.result.uri, most);
}

async function readPdf(uri: string, most: number): Promise<Picked> {
  if (!pdf) return { pages: [], problem: 'failed' };
  try {
    const into = freshFolder();
    const count = await pdf.toImages(
      uri,
      decodeURIComponent(into.uri.replace('file://', '')),
      PDF_LONGEST,
      most,
    );
    const uris = Array.from({ length: count }, (_, i) => new File(into, `page-${i}.jpg`).uri);
    return { pages: await toPages(uris) };
  } catch (error) {
    const locked = error instanceof Error && /password/i.test(error.message);
    return { pages: [], problem: locked ? 'password' : 'failed' };
  }
}

/** Files another app sent. As many pages as a paper can have. */
export async function readFiles(files: readonly { uri: string; pdf: boolean }[]): Promise<Picked> {
  const pages: Page[] = [];
  let problem: Picked['problem'];
  for (const { uri, pdf: isPdf } of files) {
    const left = MOST_PAGES - pages.length;
    if (left <= 0) break;
    const read = isPdf ? await readPdf(uri, left) : { pages: await toPages([uri]) };
    pages.push(...read.pages);
    problem ??= 'problem' in read ? read.problem : undefined;
  }
  return { pages, problem };
}

/** Opens the phone's share menu. One page goes as a picture, more as a PDF. */
export async function sendPages(name: string, pages: string[]) {
  const into = freshFolder();
  const safe = name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Paper';
  const files = pages.map((data, i) => {
    const file = new File(into, pages.length === 1 ? `${safe}.jpg` : `page-${i}.jpg`);
    file.create();
    file.write(data, { encoding: 'base64' });
    return file;
  });
  if (files.length === 1 || !pdf) {
    await shareAsync(files[0].uri, {
      mimeType: 'image/jpeg',
      dialogTitle: name,
    });
    return;
  }
  const whole = new File(into, `${safe}.pdf`);
  await pdf.fromImages(files.map(pathOf), pathOf(whole));
  await shareAsync(whole.uri, {
    mimeType: 'application/pdf',
    dialogTitle: name,
  });
}
