import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { Face } from '@/features/household/components/face';
import { findByNumber, getContact, getContacts, type Phone } from '@/features/household/contacts';
import { getSpecialDates, nextOn } from '@/features/household/dates';
import { canPick, pickNumber } from '@/shared/contacts/device';
import { useDb } from '@/shared/db/provider';
import { formatDay } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { LinkRow } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { PhotoField } from '../components/photo-field';
import { RELATIONS, type Relation } from '../constants';
import { genderFor, readKin, relationOf, usualLinks } from '../kin';
import {
  deletePerson,
  ensureYou,
  getFamily,
  getTies,
  linksFor,
  savePerson,
  wordsFor,
  type Family,
  type Ties,
} from '../people';

const FIRST_YEAR = 1850;
const label = (r: string) => r[0].toUpperCase() + r.slice(1);

type Props = { id?: number; contact?: number };

/** Adds someone to the house, or changes them. `contact` moves someone in from the contacts. */
export function PersonForm({ id, contact }: Props) {
  const db = useDb();
  const today = useToday();
  const existing = id ?? contact;
  const [family] = useState(() => getFamily(db));
  const [saved] = useState(() => (existing === undefined ? undefined : getContact(db, existing)));
  const [dates] = useState(() =>
    getSpecialDates(db).filter((d) => existing !== undefined && d.contactId === existing),
  );
  const adding = id === undefined;
  const me = saved?.family === 'you';
  const others = family.people.filter((p) => p.id !== existing);
  // Before anyone is saved there is only you, who has no row yet.
  const youId = family.you?.id ?? 0;

  const [relation, setRelation] = useState<Relation>('son');
  const [far, setFar] = useState(false);
  const [of, setOf] = useState(youId);
  const [ties, setTies] = useState<Ties>(() =>
    existing !== undefined && !adding
      ? getTies(family, existing)
      : usualLinks(family.kin, 'son', youId),
  );
  const [name, setName] = useState(saved && !(me && saved.name === 'You') ? saved.name : '');
  const [calls, setCalls] = useState(saved?.calls ?? '');
  const [photo, setPhoto] = useState(saved?.photo ?? null);
  const [phones, setPhones] = useState<Phone[] | undefined>(undefined);
  const birth = dates.find((d) => d.kind === 'birthday');
  const [bornOn, setBornOn] = useState(birth ? nextOn(birth, today) : null);
  const [born, setBorn] = useState(birth?.year ? String(birth.year) : '');
  const [passed, setPassed] = useState(saved?.passed ?? false);
  const [died, setDied] = useState(saved?.passedYear ? String(saved.passedYear) : '');
  const memory = dates.find((d) => d.kind === 'remembrance');
  const [rememberOn, setRememberOn] = useState(memory ? nextOn(memory, today) : null);
  const [sheet, setSheet] = useState<'birth' | 'memory' | null>(null);
  if (existing !== undefined && !saved) return <Redirect href="/family" />;

  const gender = adding ? genderFor(relation) : (saved?.gender ?? null);
  const { they, their } = wordsFor(me ? null : gender);
  const choose = (next: Relation, whose = of) => {
    setRelation(next);
    setOf(whose);
    setTies(usualLinks(family.kin, next, whose));
  };
  const flip = (kind: keyof Ties, who: number) =>
    setTies({
      ...ties,
      [kind]: ties[kind].includes(who) ? ties[kind].filter((x) => x !== who) : [...ties[kind], who],
    });

  const thisYear = Number(today.slice(0, 4));
  const right = (year: string) =>
    year === '' || (/^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR && Number(year) <= thisYear);
  const missing = !name.trim()
    ? me
      ? 'Type your name.'
      : 'Give them a name.'
    : !right(born) || !right(died) || (born && died && passed && Number(died) < Number(born))
      ? 'Check the year.'
      : born !== '' && !bornOn && !passed
        ? 'Choose the day of the birthday too.'
        : null;

  const read = (on: string | null, before?: { month: number; day: number }) => {
    if (!on) return null;
    // The calendar can't show 29 February most years, so keep it if it wasn't changed.
    if (before && on === nextOn(before, today)) return { month: before.month, day: before.day };
    const [, month, day] = on.split('-').map(Number);
    return { month, day };
  };
  const save = async () => {
    const birthday = read(bornOn, birth);
    if (birthday) await askToNotify();
    const you = ensureYou(db);
    const real = (ids: number[]) => ids.map((x) => (x === 0 ? you : x));
    const personId = savePerson(
      db,
      {
        name,
        calls,
        gender: me ? (saved?.gender ?? null) : gender,
        photo,
        passed: !me && passed,
        passedYear: died === '' ? null : Number(died),
        birthday: birthday && { ...birthday, year: born === '' ? null : Number(born) },
        remembered: read(rememberOn, memory),
      },
      me && family.people.length < 2
        ? null
        : {
            parents: real(ties.parents),
            children: real(ties.children),
            partners: real(ties.partners),
            siblings: real(ties.siblings),
          },
      existing,
      phones,
    );
    if (adding) router.replace({ pathname: '/person', params: { id: String(personId) } });
    else goBack();
  };

  const pick = async () => {
    Keyboard.dismiss();
    const picked = await pickNumber().catch(() => null);
    if (!picked) return;
    setPhones([{ label: picked.kind || 'Mobile', number: picked.number }]);
    if (!name.trim()) setName(picked.name);
  };
  const twin =
    phones &&
    findByNumber(
      getContacts(db).filter((c) => c.id !== existing),
      phones[0]?.number ?? '',
    );

  const everyone = others.length > 0 ? others : [{ id: 0, name: 'You', family: 'you' as const }];
  const nameOf = (p: { name: string; family: string | null }) =>
    p.family === 'you' ? 'You' : p.name;
  const people = (kind: keyof Ties, title: string, hint?: string) => (
    <Section label={title} hint={hint}>
      <Wrap>
        {everyone.map((p) => (
          <Chip
            key={p.id}
            label={nameOf(p)}
            on={ties[kind].includes(p.id)}
            role="checkbox"
            onPress={() => flip(kind, p.id)}
          />
        ))}
      </Wrap>
    </Section>
  );
  // What someone "brother of Nanna" turns out to be.
  const result = far && of !== youId ? describeNew(family, of, relation) : null;

  return (
    <FormScreen
      room="people"
      title={me ? 'You' : adding ? 'Add to the family' : 'Change'}
      saveLabel="Save"
      missing={missing}
      onSave={save}
    >
      {adding && (
        <Section label={far ? 'They are the' : 'Who are they to you?'}>
          <Wrap>
            {RELATIONS.map((r) => (
              <Chip
                key={r}
                label={label(r)}
                on={relation === r}
                role="radio"
                onPress={() => choose(r)}
              />
            ))}
            {!far && others.length > 1 && (
              <Chip label="Someone else" on={false} role="radio" onPress={() => setFar(true)} />
            )}
          </Wrap>
        </Section>
      )}
      {adding && far && (
        <Section label="of" hint={result ? `So they are your ${result}.` : undefined}>
          <Wrap>
            {everyone.map((p) => (
              <Chip
                key={p.id}
                label={nameOf(p)}
                on={of === p.id}
                role="radio"
                onPress={() => choose(relation, p.id)}
              />
            ))}
          </Wrap>
        </Section>
      )}
      <PhotoField has={photo !== null} onChange={(page) => setPhoto(page?.thumb ?? null)}>
        <Face
          contact={{ group: 'people', name: name || (me ? 'You' : '?'), role: '', photo, passed }}
          size={76}
        />
      </PhotoField>
      <Field
        label={me ? 'Your name' : 'Name'}
        value={name}
        onChange={setName}
        placeholder={me ? 'What you’re called' : 'Their name'}
      />
      <Field
        label={me ? 'What does your family call you?' : 'What do you call them?'}
        value={calls}
        onChange={setCalls}
        placeholder={me ? 'If you want' : 'Such as Nanna'}
      />
      {adding && !me && canPick && !passed && (
        <View className="gap-1.5">
          <Button
            label={phones ? `${phones[0].number}. Pick another` : 'Pick the number from your phone'}
            onPress={pick}
          />
          {twin && (
            <Text className="px-1 text-sub text-foreground">
              {twin.name} already has this number here. Open them in People and tap “Are they
              family?” instead.
            </Text>
          )}
        </View>
      )}
      {adding ? (
        <>
          {(relation === 'son' || relation === 'daughter') &&
            people('parents', 'Who are the parents?')}
          {(relation === 'brother' || relation === 'sister') &&
            ties.parents.length > 0 &&
            people('parents', 'Who are the parents?')}
          {(relation === 'father' || relation === 'mother') &&
            people('children', `Who are ${their} children?`)}
          {(relation === 'wife' || relation === 'husband') &&
            family.kin.children(of).length > 0 &&
            people('children', `Who are ${their} children?`)}
        </>
      ) : (
        others.length > 0 && (
          <>
            {people('parents', me ? 'Who are your parents?' : `Who are ${their} parents?`)}
            {people(
              'partners',
              me
                ? 'Who are you married to?'
                : `Who ${they === 'they' ? 'are' : 'is'} ${they} married to?`,
            )}
            {people('children', me ? 'Who are your children?' : `Who are ${their} children?`)}
          </>
        )
      )}
      <View className="gap-2.5 pt-1.5">
        <ValueRow
          label={me ? 'Your birthday' : 'Birthday'}
          value={bornOn ? formatDay(bornOn) : 'If you know it'}
          onPress={() => {
            Keyboard.dismiss();
            setSheet('birth');
          }}
        />
        <Field
          label="Year of birth, if you know it"
          value={born}
          onChange={(t) => setBorn(t.replace(/\D/g, '').slice(0, 4))}
          placeholder="Such as 1968"
          number
        />
      </View>
      {!me && (
        <ToggleRow
          label="They’ve passed away"
          detail="Their days are kept quietly, without an age"
          value={passed}
          onChange={setPassed}
        />
      )}
      {!me && passed && (
        <>
          <ValueRow
            label="A day to remember them"
            value={rememberOn ? formatDay(rememberOn) : 'If you want'}
            onPress={() => {
              Keyboard.dismiss();
              setSheet('memory');
            }}
          />
          <Field
            label="Year they passed away, if you know it"
            value={died}
            onChange={(t) => setDied(t.replace(/\D/g, '').slice(0, 4))}
            placeholder="Such as 2019"
            number
          />
        </>
      )}
      {!me && (
        <Text className="px-1 text-sub text-muted">
          Parents can be step or adoptive, and there can be one or more than two. It’s yours to say.
        </Text>
      )}
      {me && (
        <LinkRow
          label="Your own page"
          detail="Sizes, favourites and more"
          onPress={() => router.push({ pathname: '/person', params: { id: String(id) } })}
        />
      )}
      {!adding && !me && (
        <View className="pt-3">
          <DeleteButton
            label="Remove from the family"
            onDelete={() => {
              deletePerson(db, id);
              router.dismissTo('/family');
            }}
          />
        </View>
      )}
      <DateSheet
        key={sheet}
        open={sheet !== null}
        title={sheet === 'memory' ? 'Which day?' : 'When is the birthday?'}
        value={(sheet === 'memory' ? rememberOn : bornOn) ?? today}
        onClose={() => setSheet(null)}
        onSave={(day) => {
          if (sheet === 'memory') setRememberOn(day);
          else setBornOn(day);
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}

/** Tries the new person out in a copy of the family, to say what they would be. */
function describeNew({ kin, links, people }: Family, of: number, relation: Relation): string {
  const NEW = -1;
  const ties = usualLinks(kin, relation, of);
  const trial = readKin([...links, ...linksFor(NEW, ties)]);
  const you = people.find((p) => p.family === 'you')?.id ?? 0;
  return relationOf(trial, you, NEW, (id) =>
    id === NEW ? genderFor(relation) : (people.find((p) => p.id === id)?.gender ?? null),
  );
}
