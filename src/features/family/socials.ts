import { asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import type { IconName } from '@/shared/ui/icon';

import type { Site } from './constants';
import { contactSocials } from './schema';

export type Social = { site: Site; handle: string };

type Look = {
  label: string;
  /** A plain picture of our own, never the company's mark. */
  icon: IconName;
  /** Where a name alone leads. Null when it takes a link. */
  open: ((name: string) => string) | null;
  hint: string;
};
export const sites: Record<Site, Look> = {
  instagram: {
    label: 'Instagram',
    icon: 'photo',
    open: (n) => `https://www.instagram.com/${n}`,
    hint: 'Their name there, or a link',
  },
  facebook: {
    label: 'Facebook',
    icon: 'friends',
    open: (n) => `https://www.facebook.com/${n}`,
    hint: 'Their name there, or a link',
  },
  youtube: {
    label: 'YouTube',
    icon: 'play',
    open: (n) => `https://www.youtube.com/@${n}`,
    hint: 'Their name there, or a link',
  },
  linkedin: {
    label: 'LinkedIn',
    icon: 'work',
    open: (n) => `https://www.linkedin.com/in/${n}`,
    hint: 'Their name there, or a link',
  },
  x: {
    label: 'X',
    icon: 'chat',
    open: (n) => `https://x.com/${n}`,
    hint: 'Their name there, or a link',
  },
  snapchat: {
    label: 'Snapchat',
    icon: 'camera',
    open: (n) => `https://www.snapchat.com/add/${n}`,
    hint: 'Their name there, or a link',
  },
  telegram: {
    label: 'Telegram',
    icon: 'send',
    open: (n) => `https://t.me/${n}`,
    hint: 'Their name there, or a link',
  },
  other: { label: 'Something else', icon: 'link', open: null, hint: 'Paste a link' },
};

const findLink = (text: string) => /https?:\/\/\S+/i.exec(text)?.[0] ?? null;
const tidy = (text: string) => text.trim().replace(/^@/, '');

/** Where tapping it goes, or null if it leads nowhere. Only ever a web page. */
export function linkOf({ site, handle }: Social): string | null {
  const link = findLink(handle);
  if (link) return link.replace(/^http:/i, 'https:');
  // Someone may paste it without the start.
  if (/^[\w-]+(\.[\w-]+)+\/\S+$/.test(handle.trim())) return `https://${handle.trim()}`;
  const name = tidy(handle);
  const { open } = sites[site];
  if (!open || !name) return null;
  if (/\s/.test(name)) {
    // A full name isn't an address, but Facebook can look for it.
    return site === 'facebook'
      ? `https://www.facebook.com/search/people/?q=${encodeURIComponent(name)}`
      : null;
  }
  return open(encodeURIComponent(name));
}

/** What to show for it: a name, not a long link. */
export function shownAs(social: Social): string {
  const link = linkOf(social);
  if (!findLink(social.handle) && !social.handle.includes('/')) return social.handle.trim();
  const [host, ...path] = (link ?? '')
    .replace(/^https:\/\/(www\.)?/i, '')
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean);
  const last = path.at(-1) ?? '';
  return social.site === 'other' || last === '' ? host : decodeURIComponent(last);
}

export const getSocials = (db: SyncDb, contactId: number): Social[] =>
  db
    .select({ site: contactSocials.site, handle: contactSocials.handle })
    .from(contactSocials)
    .where(eq(contactSocials.contactId, contactId))
    .orderBy(asc(contactSocials.id))
    .all();

export function saveSocials(db: SyncDb, contactId: number, socials: readonly Social[]) {
  db.transaction((tx) => {
    tx.delete(contactSocials).where(eq(contactSocials.contactId, contactId)).run();
    socials
      .filter((s) => s.handle.trim())
      .forEach(({ site, handle }) =>
        tx.insert(contactSocials).values({ contactId, site, handle: handle.trim() }).run(),
      );
  });
}
