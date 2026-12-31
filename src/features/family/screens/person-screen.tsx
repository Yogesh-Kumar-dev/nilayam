import { Redirect, router } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';

import { Act } from '@/features/household/components/act';
import { ContactRow } from '@/features/household/components/contact-row';
import { DateTile } from '@/features/household/components/date-tile';
import { Face } from '@/features/household/components/face';
import { toMessage } from '@/features/household/contacts';
import { getSpecialDates, getUpcoming } from '@/features/household/dates';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDay, formatDayFrom, formatMonth } from '@/shared/lib/dates';
import { dial, openMap, send } from '@/shared/lib/open';
import { useToday } from '@/shared/lib/use-today';
import { toImage } from '@/shared/papers/types';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { CopyTile } from '@/shared/ui/copy-tile';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { Cell, Cells } from '../components/cells';
import { Heading } from '../components/heading';
import { ChatAct, Socials } from '../components/socials';
import type { NoteKind } from '../constants';
import { getHelpers, getSchool } from '../details';
import {
  ago,
  checkNote,
  endNote,
  getNotes,
  isNow,
  ofKind,
  toAsk,
  tooSmall,
  type Note,
} from '../notes';
import { describeRelation, getPerson, wordsFor, type Person } from '../people';
import { getSocials } from '../socials';

const FEW = 3;
const CHILDREN = [
  'son',
  'daughter',
  'child',
  'stepson',
  'stepdaughter',
  'nephew',
  'niece',
  'grandson',
  'granddaughter',
];

/** Paint for the names people use most. Others are only written. */
const PAINT: Record<string, string> = {
  red: '#D9493B',
  orange: '#EE8B34',
  yellow: '#F4CB3C',
  green: '#5FA868',
  blue: '#4E86D6',
  purple: '#8E67C9',
  violet: '#8E67C9',
  pink: '#EE8FB5',
  brown: '#8F5E3B',
  black: '#1F1A2B',
  white: '#FFFFFF',
  grey: '#9A95A3',
  gray: '#9A95A3',
  gold: '#D9A62E',
};

export function PersonScreen({ id = 0 }: { id?: number }) {
  const today = useToday();
  const person = useQuery((d) => getPerson(d, id));
  if (!person) return <Redirect href="/family" />;
  return <Page key={today} person={person} today={today} />;
}

const add = (person: Person, kind?: NoteKind) =>
  router.push({ pathname: '/note', params: { person: String(person.id), ...(kind && { kind }) } });
const openNote = (n: Note) => router.push({ pathname: '/note', params: { id: String(n.id) } });
const openAll = (person: Person, kind: NoteKind) =>
  router.push({ pathname: '/notes', params: { person: String(person.id), kind } });

type Part = {
  key: string;
  filled: boolean;
  view: ReactNode;
  /** Offered at the end of the page while it is empty. */
  offer?: { title: string; hint: string; onPress: () => void };
};

function Page({ person, today }: { person: Person; today: string }) {
  const db = useDb();
  const { id, name, phones, address, mapLink, passed, passedYear, gender } = person;
  const { notes, days, birth, socials, school, teachers } = useQuery((d) => ({
    notes: getNotes(d, id),
    days: getUpcoming(d, today).filter((x) => x.contactId === id),
    birth: getSpecialDates(d).find((x) => x.contactId === id && x.kind === 'birthday'),
    socials: getSocials(d, id),
    school: getSchool(d, id),
    teachers: getHelpers(d, id, 'teacher'),
  }));
  const { they, them, their } = wordsFor(gender);
  const me = person.family === 'you';
  const born = birth?.year ?? null;
  const birthday = days.find((x) => x.kind === 'birthday');
  const others = days.filter((x) => x.kind !== 'birthday' || passed);
  const age = born === null ? null : Number(today.slice(0, 4)) - born;
  const line = passed
    ? born && passedYear
      ? `${born} to ${passedYear}`
      : passedYear
        ? `Passed away in ${passedYear}`
        : ''
    : birthday
      ? `${birthday.year ? `Turns ${Number(birthday.on.slice(0, 4)) - birthday.year} on` : 'Birthday on'} ${formatDay(birthday.on)}`
      : '';

  const into = ofKind(notes, 'into');
  const loved = into.filter((n) => !isNow(n));
  const gifts = ofKind(notes, 'gift');
  const waiting = gifts.filter(isNow);
  const favourites = ofKind(notes, 'favourite');
  const moments = ofKind(notes, 'moment');
  const sizes = latest(ofKind(notes, 'size'));
  const small = tooSmall(sizes, born, today);
  const asked = passed ? undefined : toAsk(notes, today);
  const hasSchool =
    [school.school, school.className, school.house].some(Boolean) || teachers.length > 0;
  const mayStudy = age === null ? CHILDREN.includes(person.relation) : age >= 3 && age <= 22;
  const editSchool = () => router.push({ pathname: '/school', params: { id: String(id) } });

  const living: Part[] = [
    {
      key: 'into',
      filled: into.length > 0,
      view: (
        <>
          <Heading label="Into right now" action="Add" onPress={() => add(person, 'into')} />
          {into.length > loved.length ? (
            <Cells>
              {into.filter(isNow).map((n) => (
                <Cell
                  key={n.id}
                  label={n.day ? `Since ${monthFrom(n.day, today)}` : undefined}
                  value={n.title}
                  under={n.detail}
                  onPress={() => openNote(n)}
                />
              ))}
            </Cells>
          ) : null}
          {loved.length > 0 && (
            <LinkRow
              label="Used to love"
              detail={short(loved.map((n) => n.title))}
              onPress={() => openAll(person, 'into')}
            />
          )}
        </>
      ),
      offer: {
        title: 'Into right now',
        hint: 'What fills the day at the moment',
        onPress: () => add(person, 'into'),
      },
    },
    {
      key: 'gift',
      filled: gifts.length > 0,
      view: (
        <>
          <Heading label="Gift ideas" action="Add" onPress={() => add(person, 'gift')} />
          {waiting.map((n) => (
            <Tile key={n.id} className="flex-row items-center gap-2 px-3.5 py-2.5">
              <Pressable
                accessibilityRole="button"
                onPress={() => openNote(n)}
                className="flex-1 active:opacity-60"
              >
                <Lines title={n.title} lines={[n.detail]} />
              </Pressable>
              <Button
                label="Given"
                accessibilityLabel={`${n.title}, given`}
                size="small"
                onPress={() => endNote(db, n.id, today)}
              />
            </Tile>
          ))}
          {gifts.length > waiting.length && (
            <LinkRow
              label="Already given"
              detail={String(gifts.length - waiting.length)}
              onPress={() => openAll(person, 'gift')}
            />
          )}
        </>
      ),
      offer: {
        title: 'Gift ideas',
        hint: birthday
          ? `For ${formatDay(birthday.on)}`
          : `When ${they} ${gender ? 'mentions' : 'mention'} something`,
        onPress: () => add(person, 'gift'),
      },
    },
    {
      key: 'size',
      filled: sizes.length > 0,
      view: (
        <>
          <Heading label="Sizes" action="Add" onPress={() => add(person, 'size')} />
          <Cells across={3}>
            {sizes.map((n) => (
              <Cell
                key={n.id}
                label={n.label}
                value={n.title}
                under={n.day && monthFrom(n.day, today)}
                onPress={() => openNote(n)}
              />
            ))}
          </Cells>
          {small.length > 0 && (
            <Text className="px-1 text-sub text-muted">
              {small.map((n) => n.label).join(' and ')}{' '}
              {small.length === 1 && !/s$/i.test(small[0].label) ? 'was' : 'were'} noted{' '}
              {ago(small[0].day ?? today, today)}, so{' '}
              {small.length === 1 && !/s$/i.test(small[0].label) ? 'it' : 'they'} may be too small
              by now.
            </Text>
          )}
        </>
      ),
      offer: { title: 'Sizes', hint: 'Clothes, shoes, a ring', onPress: () => add(person, 'size') },
    },
  ];
  const favouritePart: Part = {
    key: 'favourite',
    filled: favourites.length > 0,
    view: (
      <>
        <Heading
          label={passed ? `What ${they} loved` : 'Favourites'}
          action="Add"
          onPress={() => add(person, 'favourite')}
        />
        <Cells>
          {favourites.map((n) => {
            const paint = /colou?r/i.test(n.label) ? PAINT[n.title.toLowerCase()] : undefined;
            return (
              <Cell
                key={n.id}
                label={n.label}
                value={n.title}
                onPress={() => openNote(n)}
                mark={
                  paint && (
                    <View
                      className="h-[18px] w-3.5 rounded-b rounded-t-[7px] border-2 border-foreground"
                      style={{ backgroundColor: paint }}
                    />
                  )
                }
              />
            );
          })}
        </Cells>
      </>
    ),
    offer: {
      title: passed ? `What ${they} loved` : 'Favourites',
      hint: 'Food, a colour, a song',
      onPress: () => add(person, 'favourite'),
    },
  };
  const schoolPart: Part = {
    key: 'school',
    filled: hasSchool,
    view: (
      <>
        <Heading label="School" action="Change" onPress={editSchool} />
        {school.school !== '' && (
          <Cells>
            <Cell label="School" value={school.school} />
          </Cells>
        )}
        <Cells>
          {school.className !== '' && <Cell key="class" label="Class" value={school.className} />}
          {school.house !== '' && <Cell key="house" label="House" value={school.house} />}
        </Cells>
        {teachers.map((t) => (
          <ContactRow key={t.id} contact={t} />
        ))}
      </>
    ),
    offer: mayStudy
      ? { title: 'School', hint: 'Class, house and teacher', onPress: editSchool }
      : undefined,
  };
  const rest: Part[] = [
    {
      key: 'moment',
      filled: moments.length > 0,
      view: (
        <>
          <Heading label="Moments" action="Add" onPress={() => add(person, 'moment')} />
          {moments.slice(0, FEW).map((n) => (
            <Moment key={n.id} note={n} today={today} />
          ))}
          {moments.length > FEW && (
            <LinkRow
              label="All the moments"
              detail={`${moments.length - FEW} more`}
              onPress={() => openAll(person, 'moment')}
            />
          )}
        </>
      ),
      offer: {
        title: 'Moments',
        hint: passed ? `A story about ${them}` : 'A first day, a funny thing said',
        onPress: () => add(person, 'moment'),
      },
    },
    {
      key: 'good',
      filled: ofKind(notes, 'good').length > 0,
      view: (
        <>
          <Heading label="Good to know" action="Add" onPress={() => add(person, 'good')} />
          {ofKind(notes, 'good').map((n) => (
            <Tile key={n.id} onPress={() => openNote(n)}>
              <Text className="flex-1 text-title leading-6 text-foreground">{n.title}</Text>
            </Tile>
          ))}
        </>
      ),
      offer: {
        title: 'Good to know',
        hint: 'Anything you’d want to remember',
        onPress: () => add(person, 'good'),
      },
    },
  ];
  const dayPart: Part = {
    key: 'days',
    filled: others.length > 0,
    view: (
      <>
        <Heading
          label={passed ? 'Remembered on' : 'Days to remember'}
          action={passed ? undefined : 'Add'}
          onPress={() =>
            router.push({ pathname: '/special-date', params: { contact: String(id) } })
          }
        />
        {others.map((date) => (
          <DateTile key={date.id} date={date} own />
        ))}
      </>
    ),
  };
  const parts = passed
    ? [dayPart, favouritePart, ...rest]
    : [...living, favouritePart, schoolPart, ...rest, dayPart];
  const empty = parts.filter((p) => !p.filled && p.offer);
  const hasPlace = address !== '' || mapLink !== null;

  return (
    <TaskScreen
      room={passed ? 'hall' : 'people'}
      title={me ? 'You' : 'Family'}
      action={{
        label: 'Change',
        onPress: () => router.push({ pathname: '/edit-person', params: { id: String(id) } }),
      }}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          <Face contact={person} size={76} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {name}
            </Text>
            {!me && (
              <Text className="text-body text-foreground">
                {describeRelation(person)}
                {person.calls && person.calls !== name ? `, ${person.calls}` : ''}
              </Text>
            )}
            {line !== '' && <Text className="text-body text-foreground">{line}</Text>}
          </View>
        </View>
      }
      footer={
        <Button
          label={
            passed
              ? 'Add a memory'
              : me
                ? 'Add something about you'
                : `Add something about ${person.calls || name}`
          }
          main
          onPress={() => add(person, passed ? 'moment' : undefined)}
        />
      }
    >
      {!passed && !me && phones.length + (hasPlace ? 1 : 0) > 0 && (
        <View className="flex-row gap-2">
          {phones.length > 0 && (
            <Act icon="call" label="Call" main onPress={() => dial(phones[0].number)} />
          )}
          <ChatAct phones={phones} />
          {hasPlace && <Act icon="pin" label="Maps" onPress={() => openMap(person)} />}
          <Act icon="send" label="Send" onPress={() => send(toMessage(person))} />
        </View>
      )}
      <Tile
        onPress={() => router.push({ pathname: '/edit-person', params: { id: String(id) } })}
        className="flex-row items-center gap-3 px-3.5 py-3"
      >
        <Icon name="pen" />
        <Lines
          title="Edit details"
          lines={[
            me
              ? 'Your name, photo, birthday and family'
              : passed
                ? 'Name, photo, days and family'
                : 'Name, photo, birthday, family, and if they live with you',
          ]}
        />
        <Icon name="forward" size={18} />
      </Tile>
      {asked && (
        <Tile color={colors.caution} className="gap-2.5 p-3.5">
          <View>
            <Text className="font-semibold text-title text-foreground">
              Still into {asked.title}?
            </Text>
            <Text className="text-sub text-muted">You noted it {ago(asked.checkedOn, today)}</Text>
          </View>
          <View className="flex-row gap-2">
            <Button
              label="Yes"
              size="small"
              main
              className="flex-1"
              onPress={() => checkNote(db, asked.id, today)}
            />
            <Button
              label="Not any more"
              size="small"
              className="flex-1"
              onPress={() => endNote(db, asked.id, today)}
            />
          </View>
        </Tile>
      )}
      {!passed && !me && <Socials id={id} socials={socials} them={them} />}
      {parts.map((p) => (p.filled ? <Fragment key={p.key}>{p.view}</Fragment> : null))}
      {!passed &&
        !me &&
        phones.map((p, i) => <CopyTile key={i} label={p.label} value={p.number} />)}
      {!passed && !me && address !== '' && <CopyTile label="Address" value={address} />}
      {empty.length > 0 && (
        <Text className="px-1 pt-2 text-sub text-muted">
          {empty.length === parts.length
            ? 'Start with whatever you know. Nothing has to be filled in.'
            : 'You could also add'}
        </Text>
      )}
      {empty.map(({ key, offer }) => offer && <Offer key={key} {...offer} />)}
      {!passed && (
        <Tile
          onPress={() => router.push({ pathname: '/person-health', params: { id: String(id) } })}
          className="mt-1.5 flex-row items-center gap-3 px-3.5 py-3"
        >
          <Icon name="lock" />
          <Lines
            title="Allergies, blood group and doctor"
            lines={[`Behind the lock, apart from ${me ? 'the' : their} page`]}
          />
          <Icon name="forward" size={18} />
        </Tile>
      )}
    </TaskScreen>
  );
}

/** Only the last one of each, since the older ones no longer fit. */
function latest(sizes: readonly Note[]): Note[] {
  const found = new Map<string, Note>();
  [...sizes]
    .sort((a, b) => (a.day ?? '').localeCompare(b.day ?? ''))
    .forEach((n) => found.set(n.label.toLowerCase(), n));
  return [...found.values()];
}
const monthFrom = (day: string, today: string) =>
  day.slice(0, 4) === today.slice(0, 4) ? formatMonth(day).split(' ')[0] : formatMonth(day);
const short = (names: string[]) =>
  names.length > 2 ? `${names.slice(0, 2).join(', ')}…` : names.join(', ');

function Offer({ title, hint, onPress }: NonNullable<Part['offer']>) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-3 rounded-[18px] border-2 border-dashed border-faint px-3.5 py-2 active:opacity-60"
    >
      <Lines title={title} lines={[hint]} />
      <Icon name="plus" size={22} />
    </Pressable>
  );
}

export function Moment({ note, today }: { note: Note; today: string }) {
  const { accent } = useRoom();
  const line = [note.day && formatDayFrom(note.day, today), note.detail].filter(Boolean).join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${note.title}, ${line}`}
      onPress={() => openNote(note)}
      className="flex-row items-center gap-3 active:opacity-60"
    >
      {note.thumb ? (
        <Image
          source={toImage(note.thumb)}
          resizeMode="cover"
          style={{
            width: 58,
            height: 64,
            borderTopLeftRadius: 29,
            borderTopRightRadius: 29,
            borderBottomLeftRadius: 8,
            borderBottomRightRadius: 8,
          }}
        />
      ) : (
        <View
          className="h-16 w-[58px] items-center justify-center rounded-b-lg rounded-t-[29px]"
          style={{ backgroundColor: accent }}
        >
          <Icon name="star" />
        </View>
      )}
      <Lines title={note.title} lines={[line]} />
    </Pressable>
  );
}
