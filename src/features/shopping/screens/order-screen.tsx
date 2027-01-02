import { useState } from 'react';
import { Pressable } from 'react-native';

import { AmountField } from '@/features/money/components/amount-field';
import { KindPicker } from '@/features/money/components/kind-picker';
import { TakeFrom, useTakeFrom } from '@/features/money/components/take-from';
import type { MoneyKind } from '@/features/money/constants';
import { useDb } from '@/shared/db/provider';
import { parseRupees } from '@/shared/lib/money';
import { feelDone } from '@/shared/lib/touch';
import { rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Chip } from '@/shared/ui/chip';
import { Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { inkOf, Line, Paper } from '../components/paper';
import { getApps, getNote, placeOrder } from '../notes';

/** Only how much and where. The app it was ordered in keeps the list. */
export function OrderScreen({ id }: { id?: number }) {
  const db = useDb();
  const [note] = useState(() => {
    const found = id === undefined ? undefined : getNote(db, id);
    return found?.state === 'waiting' ? found : undefined;
  });
  const [apps] = useState(() => getApps(db));
  const [amount, setAmount] = useState('');
  const [app, setApp] = useState<string | null>(apps[0] ?? null);
  const [other, setOther] = useState('');
  const [kind, setKind] = useState<MoneyKind>('groceries');
  const [ids, setIds] = useState<number[]>([]);
  const from = useTakeFrom(note?.name);
  const paise = parseRupees(amount);
  const name = (app ?? other).trim();
  return (
    <FormScreen
      room="household"
      title="I ordered it"
      saveLabel="Save in Expenses"
      missing={paise === null ? 'Type how much it was.' : !name ? 'Say which app.' : null}
      onSave={() => {
        if (paise === null) return;
        placeOrder(
          db,
          { app: name, amount: paise, kind, noteId: note?.id, ids, envelopeId: from.value },
          Date.now(),
        );
        feelDone();
        goBack();
      }}
    >
      <RoomContext value={rooms.money}>
        <AmountField
          label="How much was the order?"
          value={amount}
          onChange={setAmount}
          autoFocus
        />
      </RoomContext>
      <Section label="Which app?">
        {apps.length > 0 && (
          <Wrap>
            {apps.map((a) => (
              <Chip key={a} label={a} on={a === app} role="radio" onPress={() => setApp(a)} />
            ))}
            <Chip label="Another app" on={app === null} role="radio" onPress={() => setApp(null)} />
          </Wrap>
        )}
        {app === null && (
          <Field
            label="Name of the app"
            value={other}
            onChange={setOther}
            placeholder="Remembered for next time"
            maxLength={30}
          />
        )}
      </Section>
      <Section label="What was it for?">
        <RoomContext value={rooms.money}>
          <KindPicker value={kind} onChange={setKind} />
        </RoomContext>
      </Section>
      <RoomContext value={rooms.money}>
        <TakeFrom {...from} amount={paise} />
      </RoomContext>
      {note && (
        <Section label="Cross these off your note?" hint="Tap what you ordered. You can skip this.">
          <Paper>
            {note.items.map((i) => {
              const on = ids.includes(i.id);
              return (
                <Pressable
                  key={i.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={i.name}
                  accessibilityState={{ checked: on }}
                  onPress={() => setIds(on ? ids.filter((x) => x !== i.id) : [...ids, i.id])}
                  className="active:opacity-60"
                >
                  <Line>
                    <Text
                      className={`flex-1 px-4 py-2 font-semibold text-title ${on ? 'line-through' : ''}`}
                      style={{ color: inkOf(on) }}
                    >
                      {i.name}
                    </Text>
                  </Line>
                </Pressable>
              );
            })}
          </Paper>
        </Section>
      )}
    </FormScreen>
  );
}
