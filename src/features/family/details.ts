import { and, eq } from 'drizzle-orm';

import { getContacts, type Contact } from '@/features/household/contacts';
import type { SyncDb } from '@/shared/db/types';

import type { HelperRole } from './constants';
import { personDetails, personHelpers } from './schema';

type Row = typeof personDetails.$inferSelect;
export type School = Pick<Row, 'school' | 'className' | 'house'>;
export type Health = Pick<Row, 'allergies' | 'reaction' | 'blood' | 'hospital'>;

const NO_SCHOOL: School = { school: '', className: '', house: '' };
const NO_HEALTH: Health = { allergies: '', reaction: '', blood: '', hospital: '' };

export const getSchool = (db: SyncDb, id: number): School =>
  db
    .select({
      school: personDetails.school,
      className: personDetails.className,
      house: personDetails.house,
    })
    .from(personDetails)
    .where(eq(personDetails.contactId, id))
    .get() ?? NO_SCHOOL;

/** Only for screens behind the lock. */
export const getHealth = (db: SyncDb, id: number): Health =>
  db
    .select({
      allergies: personDetails.allergies,
      reaction: personDetails.reaction,
      blood: personDetails.blood,
      hospital: personDetails.hospital,
    })
    .from(personDetails)
    .where(eq(personDetails.contactId, id))
    .get() ?? NO_HEALTH;

export function saveDetails(db: SyncDb, id: number, input: Partial<School & Health>) {
  const values = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v.trim()]));
  db.insert(personDetails)
    .values({ contactId: id, ...values })
    .onConflictDoUpdate({ target: personDetails.contactId, set: values })
    .run();
}

export function getHelpers(db: SyncDb, id: number, role: HelperRole): Contact[] {
  const rows = db
    .select()
    .from(personHelpers)
    .where(and(eq(personHelpers.contactId, id), eq(personHelpers.role, role)))
    .all();
  return rows.length === 0
    ? []
    : getContacts(db).filter((c) => rows.some((r) => r.helperId === c.id));
}
export function setHelpers(db: SyncDb, id: number, role: HelperRole, helpers: readonly number[]) {
  db.delete(personHelpers)
    .where(and(eq(personHelpers.contactId, id), eq(personHelpers.role, role)))
    .run();
  helpers.forEach((helperId) =>
    db.insert(personHelpers).values({ contactId: id, helperId, role }).run(),
  );
}

/** What goes to a school or a babysitter. Only what was filled in. */
export const toHealthMessage = (name: string, h: Health, doctors: readonly Contact[]) =>
  [
    name,
    h.allergies && `Allergies: ${h.allergies}${h.reaction ? ` (${h.reaction})` : ''}`,
    h.blood && `Blood group: ${h.blood}`,
    h.hospital && `Goes to: ${h.hospital}`,
    ...doctors.map((d) => `Doctor: ${[d.name, d.phones[0]?.number].filter(Boolean).join(', ')}`),
  ]
    .filter(Boolean)
    .join('\n');
