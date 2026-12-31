import { and, eq, inArray, isNotNull, or } from 'drizzle-orm';

import { getContacts, savePhones, type Contact, type Phone } from '@/features/household/contacts';
import { contacts, specialDates } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';

import { readKin, relationOf, type Gender, type Kin, type Link } from './kin';
import { familyLinks } from './schema';

export type Person = Contact & {
  /** What they are to you, worked out, such as "brother". */
  relation: string;
};
export type Family = { people: Person[]; links: Link[]; kin: Kin; you: Person | undefined };
export type Ties = {
  parents: number[];
  children: number[];
  partners: number[];
  siblings: number[];
};
export type Birthday = { month: number; day: number; year: number | null };
export type PersonInput = {
  name: string;
  calls: string;
  gender: Gender;
  photo: string | null;
  passed: boolean;
  passedYear: number | null;
  birthday: Birthday | null;
  /** The yearly day to remember someone who has passed away. */
  remembered: Omit<Birthday, 'year'> | null;
};

/** Nearest first, for the row on the People page. */
const NEAREST = [
  'wife',
  'husband',
  'partner',
  'son',
  'daughter',
  'child',
  'mother',
  'father',
  'parent',
  'sister',
  'brother',
  'sibling',
];
const nearness = ({ relation }: Person) => {
  const at = NEAREST.indexOf(relation);
  return at < 0 ? NEAREST.length + relation.length : at;
};

export function getFamily(db: SyncDb): Family {
  const all = getContacts(db).filter((c) => c.family !== null);
  const links: Link[] = db.select().from(familyLinks).all();
  const kin = readKin(links);
  const you = all.find((c) => c.family === 'you');
  const genderOf = (id: number) => all.find((c) => c.id === id)?.gender ?? null;
  const people = all
    .map((c) => ({ ...c, relation: you ? relationOf(kin, you.id, c.id, genderOf) : 'family' }))
    .sort((a, b) => nearness(a) - nearness(b));
  return { people, links, kin, you: people.find((p) => p.family === 'you') };
}
export const getPerson = (db: SyncDb, id: number) => getFamily(db).people.find((p) => p.id === id);

/** What goes in brackets after a name: your own word for them, or else the relation. */
export const bracketOf = (p: Pick<Person, 'calls' | 'relation'>) => p.calls || p.relation;
/** "Your brother", "Your cousin’s wife" */
export const describeRelation = (p: Person) =>
  p.family === 'you' ? 'You' : p.relation === 'family' ? 'Family' : `Your ${p.relation}`;

export const wordsFor = (gender: Gender) =>
  gender === 'm'
    ? { they: 'he', them: 'him', their: 'his' }
    : gender === 'f'
      ? { they: 'she', them: 'her', their: 'her' }
      : { they: 'they', them: 'them', their: 'their' };

export function getTies({ kin }: Family, id: number): Ties {
  return {
    parents: kin.parents(id),
    children: kin.children(id),
    partners: kin.partners(id),
    // Once there are parents, brothers and sisters follow from them.
    siblings: kin.parents(id).length > 0 ? [] : kin.siblings(id),
  };
}

/** The middle of the house. Made the first time it is needed. */
export function ensureYou(db: SyncDb): number {
  const you = db.select({ id: contacts.id }).from(contacts).where(eq(contacts.family, 'you')).get();
  return (
    you?.id ??
    db
      .insert(contacts)
      .values({ group: 'people', name: 'You', family: 'you' })
      .returning({ id: contacts.id })
      .get().id
  );
}

function setDay(
  db: SyncDb,
  contactId: number,
  name: string,
  kind: 'birthday' | 'remembrance',
  day: { month: number; day: number; year?: number | null } | null,
) {
  const mine = and(eq(specialDates.contactId, contactId), eq(specialDates.kind, kind));
  if (!day) db.delete(specialDates).where(mine).run();
  else if (db.select().from(specialDates).where(mine).get()) {
    // Its reminders stay as they were chosen.
    db.update(specialDates).set(day).where(mine).run();
  } else {
    db.insert(specialDates)
      .values({ name, kind, contactId, notices: 1, ...day })
      .run();
  }
}

/** Also turns someone who is only a contact into one of the family. */
export function savePerson(
  db: SyncDb,
  { birthday, remembered, ...input }: PersonInput,
  ties: Ties | null,
  id?: number,
  phones?: readonly Phone[],
): number {
  return db.transaction((tx) => {
    const values = {
      ...input,
      name: input.name.trim(),
      calls: input.calls.trim(),
      passedYear: input.passed ? input.passedYear : null,
      group: 'people' as const,
    };
    let personId = id;
    if (personId === undefined) {
      personId = tx
        .insert(contacts)
        .values({ ...values, family: 'kin' })
        .returning({ id: contacts.id })
        .get().id;
    } else {
      const before = tx.select().from(contacts).where(eq(contacts.id, personId)).get();
      tx.update(contacts)
        .set({ ...values, family: before?.family ?? 'kin' })
        .where(eq(contacts.id, personId))
        .run();
      if (before && before.name !== values.name) {
        tx.update(specialDates)
          .set({ name: values.name })
          .where(and(eq(specialDates.contactId, personId), eq(specialDates.name, before.name)))
          .run();
      }
    }
    setDay(tx, personId, values.name, 'birthday', birthday);
    setDay(tx, personId, values.name, 'remembrance', input.passed ? remembered : null);
    if (phones) savePhones(tx, personId, phones);
    if (ties) setTies(tx, personId, ties);
    return personId;
  });
}

export const linksFor = (id: number, ties: Ties): Link[] => [
  ...ties.parents.map((a): Link => ({ a, b: id, kind: 'parent' })),
  ...ties.children.map((b): Link => ({ a: id, b, kind: 'parent' })),
  ...ties.partners.map((a): Link => ({ a, b: id, kind: 'partner' })),
  ...ties.siblings.map((a): Link => ({ a, b: id, kind: 'sibling' })),
];

function setTies(db: SyncDb, id: number, ties: Ties) {
  const { kin } = getFamily(db);
  // Nobody can be their own grandparent.
  const below = kin.descendants(id);
  const above = kin.ancestors(id);
  db.delete(familyLinks)
    .where(or(eq(familyLinks.a, id), eq(familyLinks.b, id)))
    .run();
  const safe = {
    ...ties,
    parents: ties.parents.filter((p) => !below.has(p)),
    children: ties.children.filter((c) => !above.has(c) && !ties.parents.includes(c)),
  };
  linksFor(id, safe)
    .filter((l) => l.a !== l.b)
    .forEach((l) => db.insert(familyLinks).values(l).onConflictDoNothing().run());
}

/** Out of the house, with everything noted about them. */
export const deletePerson = (db: SyncDb, id: number) =>
  db.transaction((tx) => {
    tx.delete(specialDates)
      .where(
        and(
          eq(specialDates.contactId, id),
          inArray(specialDates.kind, ['birthday', 'remembrance']),
        ),
      )
      .run();
    tx.delete(contacts)
      .where(and(eq(contacts.id, id), isNotNull(contacts.family)))
      .run();
  });
