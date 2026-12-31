import { asc, eq, sql } from 'drizzle-orm';

import { healthIssues } from '@/features/health/schema';
import type { SyncDb } from '@/shared/db/types';
import { mapLinkOf } from '@/shared/lib/open';

import { contactIssues, contactPhones, contacts, contactThings, things } from './schema';

type Row = typeof contacts.$inferSelect;
export type Phone = { label: string; number: string; whatsapp?: boolean };
export type Contact = Row & { phones: Phone[] };
export type ContactInput = Pick<
  Contact,
  'group' | 'name' | 'role' | 'address' | 'mapLink' | 'note' | 'phones'
> & { thingIds: number[]; issueIds: number[] };

export function getContacts(db: SyncDb): Contact[] {
  const phones = db.select().from(contactPhones).orderBy(asc(contactPhones.id)).all();
  return db
    .select()
    .from(contacts)
    .orderBy(sql`${contacts.name} collate nocase`, asc(contacts.id))
    .all()
    .map((c) => ({
      ...c,
      phones: phones
        .filter((p) => p.contactId === c.id)
        .map(({ label, number, whatsapp }) => ({ label, number, whatsapp })),
    }));
}
export const getContact = (db: SyncDb, id: number) => getContacts(db).find((c) => c.id === id);

/** Those who look after a thing. */
export function getContactsFor(db: SyncDb, thingId: number): Contact[] {
  const ids = db.select().from(contactThings).where(eq(contactThings.thingId, thingId)).all();
  return getContacts(db).filter((c) => ids.some((l) => l.contactId === c.id));
}
/** Those who help with a health issue. */
export function getContactsForIssue(db: SyncDb, issueId: number): Contact[] {
  const ids = db.select().from(contactIssues).where(eq(contactIssues.issueId, issueId)).all();
  return getContacts(db).filter((c) => ids.some((l) => l.contactId === c.id));
}

export const getLinks = (db: SyncDb, contactId: number) => ({
  things: db
    .select({ id: things.id, name: things.name, picture: things.picture })
    .from(contactThings)
    .innerJoin(things, eq(things.id, contactThings.thingId))
    .where(eq(contactThings.contactId, contactId))
    .all(),
  issues: db
    .select({ id: healthIssues.id, name: healthIssues.name })
    .from(contactIssues)
    .innerJoin(healthIssues, eq(healthIssues.id, contactIssues.issueId))
    .where(eq(contactIssues.contactId, contactId))
    .all(),
});

export function saveContact(
  db: SyncDb,
  { phones, thingIds, issueIds, ...input }: ContactInput,
  id?: number,
): number {
  const values = {
    ...input,
    name: input.name.trim(),
    role: input.role.trim(),
    address: input.address.trim(),
    note: input.note.trim(),
  };
  return db.transaction((tx) => {
    let contactId = id;
    if (contactId === undefined) {
      contactId = tx.insert(contacts).values(values).returning({ id: contacts.id }).get().id;
    } else {
      tx.update(contacts).set(values).where(eq(contacts.id, contactId)).run();
      tx.delete(contactThings).where(eq(contactThings.contactId, contactId)).run();
      tx.delete(contactIssues).where(eq(contactIssues.contactId, contactId)).run();
    }
    savePhones(tx, contactId, phones);
    for (const thingId of thingIds) tx.insert(contactThings).values({ contactId, thingId }).run();
    for (const issueId of issueIds) tx.insert(contactIssues).values({ contactId, issueId }).run();
    return contactId;
  });
}

export function savePhones(db: SyncDb, contactId: number, phones: readonly Phone[]) {
  db.delete(contactPhones).where(eq(contactPhones.contactId, contactId)).run();
  for (const { label, number, whatsapp } of phones) {
    if (!number.trim()) continue;
    db.insert(contactPhones)
      .values({ contactId, label: label.trim() || 'Phone', number: number.trim(), whatsapp })
      .run();
  }
}

export const deleteContact = (db: SyncDb, id: number) =>
  db.delete(contacts).where(eq(contacts.id, id)).run();

/** Splits what was pasted, since Maps shares a place's name and its link together. */
export function readPlace(text: string): { address: string; mapLink: string | null } {
  const link = /https:\/\/\S+/.exec(text)?.[0] ?? null;
  return { address: text.replace(link ?? '', '').replace(/\s*\n\s*/g, ', ').replace(/^[,\s]+|[,\s]+$/g, ''), mapLink: link };
}
export const writePlace = ({ address, mapLink }: { address: string; mapLink: string | null }) =>
  [address, mapLink].filter(Boolean).join('\n');

/** The last ten digits, so +91 and spaces make no difference. */
const digits = (number: string) => number.replace(/\D/g, '').slice(-10);
export const sameNumber = (a: string, b: string) => digits(a) !== '' && digits(a) === digits(b);

/** A contact already saved with this number. */
export const findByNumber = (all: readonly Contact[], number: string) =>
  all.find((c) => c.phones.some((p) => sameNumber(p.number, number)));

/** What is sent to someone else. A note is private, except the way to a place. */
export function toMessage(c: Contact): string {
  return [
    c.name + (c.role && c.group !== 'places' ? `, ${c.role}` : ''),
    ...c.phones.map((p) => (c.phones.length > 1 ? `${p.label}: ${p.number}` : p.number)),
    c.address,
    c.group === 'places' && c.note,
    mapLinkOf(c),
  ]
    .filter(Boolean)
    .join('\n');
}
