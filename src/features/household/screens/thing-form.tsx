import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { getReminderSettings } from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { Choices, DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';

import { detailLabels, duesFor, getKnown, kindLabels, recognise, willRenew } from '../catalogue';
import { Picture } from '../components/picture';
import { THING_KINDS, USUAL_NOTICES, type ThingKind } from '../constants';
import { deleteThing, getDetails, getThing, getThings, saveThing, type Detail } from '../things';

type Props = {
  id?: number;
  /** When adding: the picture that was picked, or the name that was typed. */
  picture?: string;
  name?: string;
};

const kinds = THING_KINDS.map((value) => ({ value, label: kindLabels[value].one }));

/** The usual details for its kind, filled in where they were saved, then any others. */
const withUsual = (kind: ThingKind, saved: readonly Detail[]): Detail[] => [
  ...detailLabels[kind].map(
    (label) => saved.find((d) => d.label === label) ?? { label, value: '' },
  ),
  ...saved.filter((d) => !detailLabels[kind].includes(d.label) && (d.value || d.label)),
];

export function ThingForm({ id, picture: picked, name: typed = '' }: Props) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getThing(db, id)));
  const known = getKnown(saved?.picture ?? picked ?? null) ?? recognise(saved?.name ?? typed);
  const [name, setName] = useState(saved?.name ?? (typed || known?.name || ''));
  const [kind, setKind] = useState<ThingKind>(saved?.kind ?? known?.kind ?? 'other');
  const [details, setDetails] = useState(() =>
    withUsual(kind, id === undefined ? [] : getDetails(db, id)),
  );
  const [insideId, setInside] = useState(saved?.insideId ?? null);
  const [homes] = useState(() => getThings(db).filter((t) => t.kind === 'home' && t.id !== id));
  /** The day each chosen one is due. */
  const [dues, setDues] = useState<Record<string, string>>({});
  const [asking, setAsking] = useState<string | null>(null);
  if (id !== undefined && !saved) return <Redirect href="/household" />;

  // Someone who picked a car keeps the car, whatever they call it.
  const picture = saved ? saved.picture : (known?.key ?? null);
  const suggested = duesFor(kind, picture);
  const chosen = suggested.filter((due) => dues[due.name]);
  const ask = (due: string) => {
    Keyboard.dismiss();
    setAsking(due);
  };

  const save = async () => {
    if (chosen.length > 0 && getReminderSettings(db).dates) await askToNotify();
    const thingId = saveThing(
      db,
      { kind, picture, name, insideId: kind === 'home' ? null : insideId },
      details,
      chosen.map(({ name: due, everyMonths }) => ({
        name: due,
        everyMonths,
        endsOn: dues[due],
        notices: USUAL_NOTICES,
        knock: false,
        note: '',
      })),
      id,
    );
    if (id === undefined) router.replace({ pathname: '/thing', params: { id: String(thingId) } });
    else goBack();
  };

  return (
    <FormScreen
      room="household"
      title={id === undefined ? 'Add a thing' : 'Change details'}
      saveLabel="Save thing"
      missing={name.trim() ? null : 'Give it a name.'}
      onSave={save}
    >
      <View className="items-center pb-1">
        <Picture thing={{ picture, name }} width={132} />
      </View>
      <Field label="Name" value={name} onChange={setName} placeholder="What you call it" />
      {!picture && (
        <Section label="What kind of thing is it?">
          <Choices
            label="What kind of thing is it?"
            options={kinds}
            value={kind}
            onChange={(next) => {
              setKind(next);
              setDetails(withUsual(next, details.filter((d) => d.value)));
              setDues({});
            }}
          />
        </Section>
      )}

      {details.map(({ label, value }, i) => {
        const change = (next: Partial<Detail>) =>
          setDetails(details.map((d, j) => (i === j ? { ...d, ...next } : d)));
        if (detailLabels[kind].includes(label)) {
          return (
            <Field
              key={label}
              label={`${label}, if you want`}
              value={value}
              onChange={(text) => change({ value: text })}
              placeholder="Handy when someone asks for it"
              maxLength={200}
            />
          );
        }
        return (
          <View key={i} className="flex-row gap-2">
            <Field className="flex-1" label="What" value={label} onChange={(text) => change({ label: text })} placeholder="Such as colour" />
            <Field className="flex-1" label="Is" value={value} onChange={(text) => change({ value: text })} placeholder="Blue" maxLength={200} />
          </View>
        );
      })}
      <View className="flex-row">
        <Button
          label="Add another detail"
          size="small"
          onPress={() => setDetails([...details, { label: '', value: '' }])}
        />
      </View>

      {kind !== 'home' && homes.length > 0 && (
        <Section label="Where is it?">
          <Wrap>
            {[{ id: null, name: 'Nowhere special' }, ...homes].map((home) => (
              <Chip
                key={home.id}
                label={home.name}
                on={home.id === insideId}
                role="radio"
                onPress={() => setInside(home.id)}
              />
            ))}
          </Wrap>
        </Section>
      )}

      {id === undefined && (
        <Section
          label="Should we remind you of any of these?"
          hint={
            chosen.length > 0
              ? 'You’ll hear a month before, a week before and on the day. You can change that later.'
              : 'You can add these later too.'
          }
        >
          <Wrap>
            {suggested.map((due) => (
              <Chip
                key={due.name}
                label={due.name}
                on={due.name in dues}
                role="checkbox"
                onPress={() => {
                  if (!(due.name in dues)) return ask(due.name);
                  const { [due.name]: _, ...rest } = dues;
                  setDues(rest);
                }}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {id === undefined &&
        chosen.map((due) => (
          <ValueRow
            key={due.name}
            label={`${due.name} ${willRenew(due.name) ? 'is due' : 'ends'}`}
            value={formatDayFrom(dues[due.name], today)}
            onPress={() => ask(due.name)}
          />
        ))}

      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this thing"
            onDelete={() => {
              deleteThing(db, id);
              router.dismissTo('/household');
            }}
          />
        </View>
      )}

      <DateSheet
        key={asking}
        open={asking !== null}
        title={asking ? `When ${willRenew(asking) ? `is ${asking.toLowerCase().replace('puc', 'PUC')} next due` : `does the ${asking.toLowerCase()} end`}?` : ''}
        value={(asking && dues[asking]) || today}
        onClose={() => setAsking(null)}
        onSave={(day) => {
          if (asking) setDues({ ...dues, [asking]: day });
          setAsking(null);
        }}
      />
    </FormScreen>
  );
}
