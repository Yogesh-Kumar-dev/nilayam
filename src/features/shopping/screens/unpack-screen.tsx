import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AmountField } from '@/features/money/components/amount-field';
import { KindPicker } from '@/features/money/components/kind-picker';
import { TakeFrom, useTakeFrom } from '@/features/money/components/take-from';
import type { MoneyKind } from '@/features/money/constants';
import { kinds } from '@/features/money/kinds';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatRupees, parseRupees } from '@/shared/lib/money';
import { feelDone } from '@/shared/lib/touch';
import { colors, rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Choices, Section } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Sheet } from '@/shared/ui/sheet';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { Bag } from '../components/bag';
import {
  countThings,
  getActive,
  goBackOut,
  inBag,
  setKind,
  stillToGet,
  titleOf,
  unpackBill,
  unpackEach,
  unpackFree,
  type Item,
  type Note,
} from '../notes';

const ways = [
  { value: 'each', label: 'One by one' },
  { value: 'bill', label: 'One bill' },
] as const;

/** At home. What it all cost is written down here, and never while shopping. */
export function UnpackScreen({ note }: { note: Note }) {
  const db = useDb();
  const items = inBag(note);
  const [way, setWay] = useState<'each' | 'bill'>('each');
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [onBill, setOnBill] = useState<number[]>([]);
  const [total, setTotal] = useState('');
  const [billKind, setBillKind] = useState<MoneyKind | null>(null);
  const [changing, setChanging] = useState<Item | null>(null);
  const out = useQuery(getActive);
  const from = useTakeFrom(note.name);

  const prices = new Map(
    items.flatMap((i) => {
      const amount = parseRupees(typed[i.id] ?? '');
      return amount ? [[i.id, amount] as const] : [];
    }),
  );
  const sum = [...prices.values()].reduce((a, b) => a + b, 0);
  const wrong = items.some((i) => (typed[i.id] ?? '').trim() && !prices.has(i.id));
  const bill = items.filter((i) => onBill.includes(i.id));
  const amount = parseRupees(total);
  const kind = billKind ?? bill[0]?.kind ?? 'groceries';
  const left = stillToGet(note);

  const ready = way === 'each' ? prices.size > 0 && !wrong : bill.length > 0 && amount !== null;
  const save = () => {
    feelDone();
    if (way === 'each') return unpackEach(db, note.id, prices, undefined, from.value);
    if (amount === null) return;
    unpackBill(
      db,
      note.id,
      bill.map((i) => i.id),
      { amount, kind, envelopeId: from.value },
    );
    setOnBill([]);
    setTotal('');
    setBillKind(null);
  };
  return (
    <TaskScreen
      room="household"
      title="Unpack the bag"
      footer={
        <>
          <Button
            label={
              way === 'each'
                ? prices.size > 0
                  ? `Save ${countThings(prices.size)}, ${formatRupees(sum)}`
                  : 'Save'
                : amount !== null && bill.length > 0
                  ? `Save this bill, ${formatRupees(amount)}`
                  : 'Save this bill'
            }
            main
            disabled={!ready}
            onPress={save}
          />
          <Button label="Unpack the rest later" onPress={goBack} />
        </>
      }
    >
      <View className="flex-row items-center gap-3.5">
        <Bag count={items.length} width={64} />
        <Lines
          title={titleOf(note)}
          lines={[
            way === 'each'
              ? 'Type what each thing cost as you take it out.'
              : 'Tap what was on the same bill, then type its total.',
          ]}
        />
      </View>
      <Choices label="How did you pay?" options={ways} wide value={way} onChange={setWay} />
      {way === 'each' ? (
        items.map((i) => (
          <Tile key={i.id} className="flex-row items-center gap-2.5 py-2 pl-3.5 pr-2">
            <View className="flex-1">
              <Text className="font-semibold text-title text-foreground">{i.name}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${i.name} is under ${kinds[i.kind].label}. Change it`}
                hitSlop={8}
                onPress={() => setChanging(i)}
                className="self-start active:opacity-60"
              >
                <Text className="text-sub text-muted underline">{kinds[i.kind].label}</Text>
              </Pressable>
              {i.medicineId !== null && (
                <Text className="text-meta text-muted">Adds a pack to what you have left</Text>
              )}
            </View>
            <View className="w-[116px] flex-row items-center rounded-[13px] bg-background pl-3">
              <Text aria-hidden className="font-semibold text-title text-foreground">
                ₹
              </Text>
              <TextInput
                accessibilityLabel={`Price of ${i.name}, in rupees`}
                value={typed[i.id] ?? ''}
                onChangeText={(text) => setTyped({ ...typed, [i.id]: text.replace(/[^\d.]/g, '') })}
                placeholder="Price"
                placeholderTextColor={colors.muted}
                selectionColor={colors.foreground}
                keyboardAppearance="light"
                keyboardType="decimal-pad"
                maxLength={9}
                className="min-h-12 min-w-0 flex-1 px-1.5 font-semibold text-title text-foreground outline-none"
              />
            </View>
          </Tile>
        ))
      ) : (
        <>
          <View className="flex-row flex-wrap gap-2">
            {items.map((i) => (
              <Chip
                key={i.id}
                label={i.name}
                on={onBill.includes(i.id)}
                role="checkbox"
                onPress={() =>
                  setOnBill(
                    onBill.includes(i.id) ? onBill.filter((x) => x !== i.id) : [...onBill, i.id],
                  )
                }
              />
            ))}
          </View>
          <RoomContext value={rooms.money}>
            <AmountField
              label={
                bill.length > 0 ? `Total for ${countThings(bill.length)}` : 'Total on the bill'
              }
              value={total}
              onChange={setTotal}
            />
            {bill.length > 0 && (
              <Section label="What was it for?">
                <KindPicker value={kind} onChange={setBillKind} />
              </Section>
            )}
          </RoomContext>
        </>
      )}
      <RoomContext value={rooms.money}>
        <TakeFrom {...from} amount={way === 'each' ? sum : amount} />
      </RoomContext>
      {left.length > 0 && (
        <Text className="px-1 pt-1 text-sub text-muted">
          Not bought, so it’s on your next note: {left.map((i) => i.name).join(', ')}.
        </Text>
      )}
      <View className="pt-1">
        {!out && !note.items.some((i) => i.unpacked) && (
          <LinkRow label="I’m still shopping" onPress={() => goBackOut(db, note.id)} />
        )}
        <LinkRow
          label="Empty it without prices"
          onPress={() => {
            feelDone();
            unpackFree(db, note.id, Date.now());
          }}
        />
      </View>
      <Sheet
        open={changing !== null}
        onClose={() => setChanging(null)}
        title={changing?.name ?? ''}
        text="It’s remembered for the next time you buy it."
      >
        <RoomContext value={rooms.money}>
          <KindPicker
            value={changing?.kind ?? 'groceries'}
            onChange={(next) => {
              if (changing) setKind(db, changing.id, next);
              setChanging(null);
            }}
          />
        </RoomContext>
      </Sheet>
    </TaskScreen>
  );
}
