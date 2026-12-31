import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Image, Keyboard, Pressable, View } from 'react-native';

import { getSpecialDates } from '@/features/household/dates';
import { useDb } from '@/shared/db/provider';
import { formatDay, formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { toImage, type Page } from '@/shared/papers/types';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import type { IconName } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { Way } from '@/shared/ui/way';

import { PhotoField } from '../components/photo-field';
import { NOTE_KINDS, type NoteKind } from '../constants';
import { deleteNote, endNote, getNote, saveNote } from '../notes';
import { getPerson, wordsFor } from '../people';

const kinds: Record<NoteKind, { label: string; icon: IconName }> = {
  into: { label: 'Into', icon: 'heart' },
  gift: { label: 'Gift idea', icon: 'gift' },
  size: { label: 'Size', icon: 'shirt' },
  favourite: { label: 'Favourite', icon: 'star' },
  moment: { label: 'Moment', icon: 'camera' },
  good: { label: 'Good to know', icon: 'question' },
};
const SIZES = ['Shirt', 'Trousers', 'Shoes', 'Dress', 'Blouse', 'Bangle', 'Ring'];
const FAVOURITES = ['Food', 'Colour', 'Book', 'Film', 'Song', 'Place'];

type Props = { id?: number; person?: number; kind?: string };

/** One place for anything noticed about someone. */
export function NoteForm({ id, person: personParam, kind: kindParam }: Props) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getNote(db, id)));
  const personId = saved?.contactId ?? personParam ?? 0;
  const [person] = useState(() => getPerson(db, personId));
  const [birthday] = useState(() =>
    getSpecialDates(db).find((d) => d.contactId === personId && d.kind === 'birthday'),
  );
  const [kind, setKind] = useState<NoteKind>(
    saved?.kind ?? NOTE_KINDS.find((k) => k === kindParam) ?? (person?.passed ? 'moment' : 'into'),
  );
  const [title, setTitle] = useState(saved?.title ?? '');
  const [detail, setDetail] = useState(saved?.detail ?? '');
  const usual = kind === 'size' ? SIZES : FAVOURITES;
  const [label, setLabel] = useState(saved?.label ?? '');
  const [typing, setTyping] = useState(saved ? !usual.includes(saved.label) : false);
  const [day, setDay] = useState<string | null>(saved ? saved.day : today);
  const [forBirthday, setForBirthday] = useState(saved?.forBirthday ?? birthday !== undefined);
  const [photo, setPhoto] = useState<Page | null | undefined>(undefined);
  const [dating, setDating] = useState(false);
  if (!person || (id !== undefined && !saved)) return <Redirect href="/family" />;

  const me = person.family === 'you';
  const { they, them, their } = wordsFor(person.gender);
  const does = person.gender ? 'does' : 'do';
  const thumb = photo === undefined ? saved?.thumb : photo?.thumb;
  const offered = NOTE_KINDS.filter((k) => !person.passed || !['into', 'gift', 'size'].includes(k));
  const labelled = kind === 'size' || kind === 'favourite';
  const missing =
    labelled && !label.trim()
      ? kind === 'size'
        ? 'Say what it’s the size of.'
        : 'Say which favourite.'
      : !title.trim()
        ? kind === 'size'
          ? 'Type the size.'
          : kind === 'moment'
            ? 'Say what happened.'
            : 'Say what it is.'
        : null;
  const save = () => {
    saveNote(
      db,
      personId,
      {
        kind,
        title,
        label: labelled ? label : '',
        detail: kind === 'size' || kind === 'favourite' || kind === 'good' ? '' : detail,
        day:
          kind === 'into' || kind === 'size' || kind === 'moment'
            ? day
            : kind === 'gift'
              ? (saved?.day ?? today)
              : null,
        forBirthday: kind === 'gift' && birthday !== undefined && forBirthday,
      },
      today,
      id,
      kind === 'moment' ? photo : undefined,
    );
    goBack();
  };
  const dayRow = (text: string) => (
    <>
      <ValueRow
        label={text}
        value={day === null ? 'Not sure' : day === today ? 'Today' : formatDayFrom(day, today)}
        onPress={() => {
          Keyboard.dismiss();
          setDating(true);
        }}
      />
      {day !== null && kind !== 'size' && (
        <View className="flex-row">
          <Chip label="Not sure when" on={false} role="checkbox" onPress={() => setDay(null)} />
        </View>
      )}
    </>
  );

  return (
    <FormScreen
      room={person.passed ? 'hall' : 'people'}
      title={me ? 'About you' : `About ${person.calls || person.name}`}
      saveLabel="Save"
      missing={missing}
      onSave={save}
    >
      {id === undefined && (
        <Section label={person.passed ? 'What do you remember?' : 'What did you notice?'}>
          {[0, 3].map((from) => (
            <View key={from} accessibilityRole="radiogroup" className="flex-row gap-2">
              {offered.slice(from, from + 3).map((k) => (
                <Way
                  key={k}
                  icon={kinds[k].icon}
                  label={kinds[k].label}
                  on={k === kind}
                  onPress={() => {
                    setKind(k);
                    setLabel('');
                    setTyping(false);
                  }}
                />
              ))}
            </View>
          ))}
        </Section>
      )}
      {labelled && (
        <Section label={kind === 'size' ? 'Size of' : 'Favourite'}>
          <Wrap>
            {usual.map((l) => (
              <Chip
                key={l}
                label={l}
                on={!typing && label === l}
                role="radio"
                onPress={() => {
                  setTyping(false);
                  setLabel(l);
                }}
              />
            ))}
            <Chip
              label="Something else"
              on={typing}
              role="radio"
              onPress={() => {
                setTyping(true);
                setLabel('');
              }}
            />
          </Wrap>
          {typing && (
            <Field
              label="What?"
              value={label}
              onChange={setLabel}
              placeholder={kind === 'size' ? 'Such as a cap' : 'Such as a sweet'}
            />
          )}
        </Section>
      )}
      {kind === 'into' && (
        <>
          <Field
            label={me ? 'What are you into?' : `What ${person.gender ? 'is' : 'are'} ${they} into?`}
            value={title}
            onChange={setTitle}
            placeholder="Such as football"
          />
          {dayRow('Since')}
          <Field
            label="Anything more?"
            value={detail}
            onChange={setDetail}
            placeholder="Such as a team or a friend there"
          />
        </>
      )}
      {kind === 'gift' && (
        <>
          <Field
            label="What?"
            value={title}
            onChange={setTitle}
            placeholder="Such as goalkeeper gloves"
          />
          <Field
            label="Where did it come up?"
            value={detail}
            onChange={setDetail}
            placeholder="If you want"
          />
          {birthday && (
            <Section
              label="For"
              hint={forBirthday ? 'You’ll hear about it two weeks before.' : undefined}
            >
              <Wrap>
                <Chip
                  label={`Birthday, ${formatDay(`2024-${String(birthday.month).padStart(2, '0')}-${String(birthday.day).padStart(2, '0')}`)}`}
                  on={forBirthday}
                  role="radio"
                  onPress={() => setForBirthday(true)}
                />
                <Chip
                  label="Any time"
                  on={!forBirthday}
                  role="radio"
                  onPress={() => setForBirthday(false)}
                />
              </Wrap>
            </Section>
          )}
          {id !== undefined && saved?.endedOn && (
            <Button
              label="It wasn’t given yet"
              onPress={() => {
                endNote(db, id, null);
                goBack();
              }}
            />
          )}
        </>
      )}
      {kind === 'size' && (
        <>
          <Field
            label="Size"
            value={title}
            onChange={setTitle}
            placeholder="Such as UK 3 or 10 years"
          />
          {dayRow('Measured')}
          <Text className="px-1 text-sub text-muted">
            The date stays with it, so you know when it may no longer fit.
          </Text>
        </>
      )}
      {kind === 'favourite' && (
        <Field
          label="What is it?"
          value={title}
          onChange={setTitle}
          placeholder={
            me ? 'What you like best' : `What ${they} ${person.gender ? 'likes' : 'like'} best`
          }
        />
      )}
      {kind === 'moment' && (
        <>
          <Field
            label="What happened?"
            value={title}
            onChange={setTitle}
            placeholder="Such as the first bicycle ride"
          />
          {dayRow('When?')}
          <Field
            label="Where, or anything you want to keep"
            value={detail}
            onChange={setDetail}
            placeholder="If you want"
            multiline
          />
          <PhotoField has={Boolean(thumb)} onChange={setPhoto}>
            {thumb ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See the whole photo"
                disabled={photo !== undefined || id === undefined}
                onPress={() => router.push({ pathname: '/note-photo', params: { id: String(id) } })}
              >
                <Image
                  source={toImage(thumb)}
                  resizeMode="cover"
                  style={{ width: 96, height: 104, borderRadius: 14 }}
                />
              </Pressable>
            ) : null}
          </PhotoField>
        </>
      )}
      {kind === 'good' && (
        <Field
          label="What should you remember?"
          value={title}
          onChange={setTitle}
          placeholder={me ? 'Anything' : `Such as what ${they} ${does}n’t like`}
          multiline
        />
      )}
      {!me && !person.passed && kind === 'good' && (
        <Text className="px-1 text-sub text-muted">
          A good test is whether you’d be happy for {them} to read {their} page. Allergies go behind
          the lock.
        </Text>
      )}
      {id !== undefined && kind === 'into' && (
        <Button
          label={saved?.endedOn ? 'Back into it' : 'Not any more'}
          onPress={() => {
            endNote(db, id, saved?.endedOn ? null : today);
            goBack();
          }}
        />
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this"
            onDelete={() => {
              deleteNote(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={String(dating)}
        open={dating}
        title="Which day?"
        value={day ?? today}
        max={today}
        onClose={() => setDating(false)}
        onSave={(next) => {
          setDay(next);
          setDating(false);
        }}
      />
    </FormScreen>
  );
}
