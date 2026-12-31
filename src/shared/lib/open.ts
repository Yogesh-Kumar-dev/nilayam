import { Linking, Platform, Share } from 'react-native';

/** Opens the dialler with the number filled in. The person still has to press call. */
export const dial = (number: string) =>
  Linking.openURL(`tel:${encodeURIComponent(number.replace(/[^\d+*#]/g, ''))}`).catch(() => {});

export type Place = { address: string; mapLink: string | null };

const searchLink = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** A link anyone can open. */
export const mapLinkOf = ({ address, mapLink }: Place) =>
  mapLink ?? (address ? searchLink(address) : null);

export async function openMap(place: Place) {
  const link = mapLinkOf(place);
  if (!link) return;
  // Without a link of its own, any maps app will do.
  if (!place.mapLink && Platform.OS === 'android') {
    try {
      return await Linking.openURL(`geo:0,0?q=${encodeURIComponent(place.address)}`);
    } catch {
      // No maps app, so the browser has to do.
    }
  }
  await Linking.openURL(link).catch(() => {});
}

export const send = (message: string) => Share.share({ message }).catch(() => {});

export const openLink = (link: string) => Linking.openURL(link).catch(() => {});

const HOME_CODE = '91';
/** The number as WhatsApp wants it. One without a country is taken to be from India. */
export function whatsappNumber(number: string): string {
  const digits = number.replace(/\D/g, '');
  if (number.trim().startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  const local = digits.replace(/^0+/, '');
  return local.length === 10 ? HOME_CODE + local : local;
}
export const openWhatsapp = (number: string) =>
  openLink(`https://wa.me/${whatsappNumber(number)}`);
