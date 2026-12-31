import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { Face } from '@/features/household/components/face';
import { findByNumber, getContact, getContacts, type Phone } from '@/features/household/contacts';
import { getSpecialDates } from '@/features/household/dates';
import { ALLERGENS, DIETS, type Allergen, type Diet } from '@/features/meals/constants';
import { avoidableLabels, dietLabels } from '@/features/meals/labels';
import { getEater, saveEater } from '@/features/meals/table';
import { getTiffinAtNight, setTiffinAtNight } from '@/features/meals/tiffin';
import { canPick, pickNumber } from '@/shared/contacts/device';
import { useDb } from '@/shared/db/provider';
import { readDay, typeDay } from '@/shared/lib/typed-date';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DayField } from '@/shared/ui/day-field';
import { DeleteButton, Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { LinkRow } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { FacePhotoField } from '../components/face-photo-field';
import { RELATIONS, type Relation } from '../constants';
import { fitAs, floorFor, floorsOf, genderFor, hasRoomFor, usualLinks, type TieKind } from '../kin';
import {
  deletePerson,
  ensureYou,
  getFamily,
  getTies,
  moveTo,
  savePerson,
  tryOut,
  wordsFor,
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

  const [relation, setRelation] = useState<Relation | null>(() => {
    if (adding) return 'son';
    const now = family.people.find((p) => p.id === existing)?.relation;
    return RELATIONS.find((r) => r === now) ?? null;
  });
  const [far, setFar] = useState(false);
  const [of, setOf] = useState(youId);
  const [ties, setTies] = useState<Ties>(() =>
    existing !== undefined && !adding
      ? getTies(family, existing)
      : usualLinks(family.kin, 'son', youId),
  );
  // Everyone chosen at some point stays in sight, so a slip can be undone.
  const [shown, setShown] = useState<Record<TieKind, number[]>>(ties);
  const [opened, setOpened] = useState<(TieKind | 'of')[]>([]);
  const [name, setName] = useState(saved && !(me && saved.name === 'You') ? saved.name : '');
  const [calls, setCalls] = useState(saved?.calls ?? '');
  const [photo, setPhoto] = useState(saved?.photo ?? null);
  const [phones, setPhones] = useState<Phone[] | undefined>(undefined);
  const birth = dates.find((d) => d.kind === 'birthday');
  const [born, setBorn] = useState(birth ? typeDay(birth) : '');
  const [eater] = useState(() => (existing === undefined ? undefined : getEater(db, existing)));
  const [atHome, setAtHome] = useState(eater?.atHome ?? false);
  const [visits, setVisits] = useState(eater?.visits ?? false);
  const [away, setAway] = useState(eater?.away ?? false);
  const [tiffin, setTiffin] = useState(() =>
    me ? getTiffinAtNight(db) : (eater?.tiffinAtNight ?? false),
  );
  const [diet, setDiet] = useState<Diet | null>(eater?.diet ?? null);
  const [allergens, setAllergens] = useState<Allergen[]>(eater?.allergens ?? []);
  const [passed, setPassed] = useState(saved?.passed ?? false);
  const [died, setDied] = useState(saved?.passedYear ? String(saved.passedYear) : '');
  const memory = dates.find((d) => d.kind === 'remembrance');
  const [remember, setRemember] = useState(memory ? typeDay({ ...memory, year: null }) : '');
  if (existing !== undefined && !saved) return <Redirect href="/family" />;

  const gender = relation ? genderFor(relation) : (saved?.gender ?? null);
  const { they, their } = wordsFor(me ? null : gender);
  const choose = (next: Relation, whose = of) => {
    setRelation(next);
    setOf(whose);
    setTies(
      existing !== undefined && !adding
        ? moveTo(family, existing, next, whose)
        : usualLinks(family.kin, next, whose),
    );
  };
  const flip = (kind: TieKind, who: number) => {
    setShown({ ...shown, [kind]: [...shown[kind], who] });
    setTies({
      ...ties,
      [kind]: ties[kind].includes(who) ? ties[kind].filter((x) => x !== who) : [...ties[kind], who],
    });
  };

  const thisYear = Number(today.slice(0, 4));
  const years = [FIRST_YEAR, thisYear] as const;
  const birthday = readDay(born, ...years);
  const remembered = readDay(remember, ...years);
  const right = (year: string) =>
    year === '' || (/^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR && Number(year) <= thisYear);
  const missing = !name.trim()
    ? me
      ? 'Type your name.'
      : 'Give them a name.'
    : born !== '' && !birthday
      ? 'Check the birthday.'
      : !me && passed && remember !== '' && !remembered
        ? 'Check the day to remember them.'
        : !right(died) || (passed && died && birthday?.year && Number(died) < birthday.year)
          ? 'Check the year.'
          : !me && !passed && atHome && !diet
            ? `Choose what ${they} ${they === 'they' ? 'eat' : 'eats'}.`
            : null;

  const save = async () => {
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
        birthday,
        remembered,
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
    if (!me && !passed && diet && (atHome || eater)) {
      saveEater(db, personId, {
        atHome,
        visits,
        away: atHome && visits && away,
        tiffinAtNight: tiffin,
        diet,
        allergens,
      });
    }
    if (me) setTiffinAtNight(db, tiffin);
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
  const genderOf = (x: number) => family.people.find((p) => p.id === x)?.gender ?? null;
  const floors = floorsOf(
    family.kin,
    youId,
    family.people.map((p) => p.id),
  );
  const whose = {
    kin: family.kin,
    floors,
    id: existing ?? -1,
    floor: relation && !me ? floorFor(floors, relation, of) : (floors.get(existing ?? youId) ?? 0),
    ties,
  };
  /** Opens the ones left out, for the families a guess doesn't fit. */
  const more = (kind: TieKind | 'of', first: boolean) => (
    <Chip
      label={first ? 'Choose someone' : 'Someone else'}
      on={false}
      role="checkbox"
      onPress={() => setOpened([...opened, kind])}
    />
  );
  const people = (kind: TieKind, title: string) => {
    const fits = everyone.map((p) => ({ p, fit: fitAs(kind, p.id, whose) }));
    const open = opened.includes(kind);
    const offered = fits.filter(
      ({ p, fit }) => fit === 'likely' || (fit === 'maybe' && (open || shown[kind].includes(p.id))),
    );
    const rest = fits.filter(({ fit }) => fit !== 'no').length - offered.length;
    if (offered.length + rest === 0) return null;
    return (
      <Section label={title}>
        <Wrap>
          {offered.map(({ p }) => (
            <Chip
              key={p.id}
              label={nameOf(p)}
              on={ties[kind].includes(p.id)}
              role="checkbox"
              onPress={() => flip(kind, p.id)}
            />
          ))}
          {rest > 0 && more(kind, offered.length === 0)}
        </Wrap>
      </Section>
    );
  };
  // What you already have isn't asked again. For someone else in the family, anything goes.
  const relations = RELATIONS.filter(
    (r) => far || relation === r || hasRoomFor(family.kin, r, youId, genderOf),
  );
  const ofWhom = everyone.filter(
    (p) =>
      opened.includes('of') ||
      of === p.id ||
      !relation ||
      hasRoomFor(family.kin, relation, p.id, genderOf),
  );
  const tiffinRow = (
    <ToggleRow
      label={me ? 'You have breakfast items for dinner' : 'Has breakfast items for dinner'}
      detail={`Such as idly or dosa at night. ${me ? 'Your' : `${their[0].toUpperCase()}${their.slice(1)}`} dinner list shows those instead of rice and curries`}
      value={tiffin}
      onChange={setTiffin}
    />
  );
  // What someone "brother of Nanna" turns out to be.
  const result =
    far && relation && of !== youId ? tryOut(family, existing ?? -1, ties, gender) : null;
  const now = family.people.find((p) => p.id === existing)?.relation;

  return (
    <FormScreen
      room="people"
      title={me ? 'You' : adding ? 'Add to the family' : 'Change'}
      saveLabel="Save"
      missing={missing}
      onSave={save}
    >
      {!me && (
        <Section
          label={far ? 'They are the' : 'Who are they to you?'}
          hint={!adding && !relation && now !== 'family' ? `Now your ${now}.` : undefined}
        >
          <Wrap>
            {relations.map((r) => (
              <Chip
                key={r}
                label={label(r)}
                on={relation === r}
                role="radio"
                onPress={() => choose(r)}
              />
            ))}
            {!far && others.length > 1 && (
              <Chip
                label="Someone else"
                on={false}
                role="radio"
                onPress={() => {
                  setFar(true);
                  // Someone already here stays as they are until a new place is chosen.
                  if (!adding) setRelation(null);
                }}
              />
            )}
          </Wrap>
        </Section>
      )}
      {!me && far && (
        <Section label="of" hint={result ? `So they are your ${result}.` : undefined}>
          <Wrap>
            {ofWhom.map((p) => (
              <Chip
                key={p.id}
                label={nameOf(p)}
                on={of === p.id}
                role="radio"
                onPress={() => (relation ? choose(relation, p.id) : setOf(p.id))}
              />
            ))}
            {ofWhom.length < everyone.length && more('of', false)}
          </Wrap>
        </Section>
      )}
      <FacePhotoField has={photo !== null} onChange={setPhoto}>
        <Face
          contact={{ group: 'people', name: name || (me ? 'You' : '?'), role: '', photo, passed }}
          size={76}
        />
      </FacePhotoField>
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
      <DayField
        label={me ? 'Your birthday' : 'Birthday, if you know it'}
        value={born}
        onChange={setBorn}
        years={years}
      />
      {me && tiffinRow}
      {!me && !passed && (
        <ToggleRow
          label="Lives with us"
          detail={
            atHome ? 'Counted when meals are planned' : 'Turn it on to plan meals for them too'
          }
          value={atHome}
          onChange={setAtHome}
        />
      )}
      {!me && !passed && atHome && (
        <>
          <Section label={`What ${they === 'they' ? 'do' : 'does'} ${they} eat?`}>
            <Wrap>
              {DIETS.map((d) => (
                <Chip
                  key={d}
                  label={dietLabels[d]}
                  on={diet === d}
                  role="radio"
                  onPress={() => setDiet(d)}
                />
              ))}
            </Wrap>
          </Section>
          {tiffinRow}
          <Section
            label="Allergic to anything?"
            hint="Shown on meals, so whoever cooks can see it. What to do about it stays behind the lock on their page."
          >
            <Wrap>
              {ALLERGENS.map((a) => (
                <Chip
                  key={a}
                  label={avoidableLabels[a]}
                  on={allergens.includes(a)}
                  role="checkbox"
                  onPress={() =>
                    setAllergens(
                      allergens.includes(a) ? allergens.filter((x) => x !== a) : [...allergens, a],
                    )
                  }
                />
              ))}
            </Wrap>
          </Section>
          <ToggleRow
            label="Stays in a hostel or PG"
            detail="Or is often away. Say when they’re home from the week in Meals"
            value={visits}
            onChange={setVisits}
          />
          {visits && (
            <ToggleRow
              label="At home now"
              detail="Counted in the meals only while this is on"
              value={!away}
              onChange={(home) => setAway(!home)}
            />
          )}
        </>
      )}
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
          <DayField
            label="A day to remember them, if you want"
            value={remember}
            onChange={setRemember}
            years={years}
            yearless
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
    </FormScreen>
  );
}
