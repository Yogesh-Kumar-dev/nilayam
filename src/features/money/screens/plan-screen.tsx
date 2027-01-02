import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { syncReminders } from '@/features/reminders/sync';
import { useDb } from '@/shared/db/provider';
import { formatDay } from '@/shared/lib/dates';
import { formatRupees, parseRupees, toRupeeText } from '@/shared/lib/money';
import { feelDone } from '@/shared/lib/touch';
import { useToday } from '@/shared/lib/use-today';
import { useTyping } from '@/shared/lib/use-typing';
import { askToNotify } from '@/shared/notifications/device';
import { colors, rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Wrap } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { Lamp } from '@/shared/ui/lamp';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { EnvelopeArt } from '../components/envelope';
import { getMoneySettings } from '../months';
import { getPlan, savePlan, shortName } from '../plan';

/** What often comes once in a while, and whether it is paid bit by bit. */
const IDEAS = [
  { name: 'School fees', many: false },
  { name: 'A birthday', many: true },
  { name: 'A trip', many: true },
] as const;

type Row = {
  key: string;
  id?: number;
  name: string;
  /** Named by the person. */
  own?: boolean;
  typed: string;
  many: boolean;
  occasionId: number | null;
  day?: string;
};

/** A month before it is spent: what is fixed, what only it has, and everyday money. */
export function PlanScreen() {
  const db = useDb();
  const today = useToday();
  const typing = useTyping();
  const [plan] = useState(() => getPlan(db, today));
  const { month, before, fixed, spentBefore } = plan;
  const [count, setCount] = useState(0);
  const [rows, setRows] = useState<Row[]>(() =>
    plan.envelopes.map((e) => ({
      key: `saved:${e.id}`,
      id: e.id,
      name: e.name,
      typed: toRupeeText(e.amount),
      many: e.many,
      occasionId: e.occasionId,
    })),
  );
  const [everyday, setEveryday] = useState(() =>
    plan.everyday === null ? '' : toRupeeText(plan.everyday),
  );

  const name = shortName(month);
  const fixedTotal = fixed.reduce((sum, f) => sum + f.amount, 0);
  const extra = rows.reduce((sum, r) => sum + (parseRupees(r.typed) ?? 0), 0);
  const daily = parseRupees(everyday) ?? 0;
  const total = fixedTotal + extra + daily;
  const unnamed = rows.some((r) => !r.name.trim());
  const open = rows.find((r) => parseRupees(r.typed) === null);
  const missing = unnamed
    ? 'Say what it’s for.'
    : open
      ? `Type how much for ${open.name.trim()}.`
      : everyday.trim() && parseRupees(everyday) === null
        ? 'Type how much for everyday.'
        : total === 0
          ? 'Type how much you need.'
          : null;

  const add = (row: Omit<Row, 'key' | 'typed'>) => {
    setRows([...rows, { ...row, key: `new:${count}`, typed: '' }]);
    setCount(count + 1);
  };
  const change = (key: string, next: Partial<Row>) =>
    setRows(rows.map((r) => (r.key === key ? { ...r, ...next } : r)));
  const festivals = plan.festivals.filter((o) => !rows.some((r) => r.occasionId === o.id));
  const ideas = IDEAS.filter((i) => !rows.some((r) => r.name === i.name));

  const save = async () => {
    savePlan(
      db,
      month,
      rows.map(({ id, name: what, typed, many, occasionId }) => ({
        id,
        name: what,
        amount: parseRupees(typed) ?? 0,
        many,
        occasionId,
      })),
      total,
    );
    feelDone();
    // A first budget turns on the reminder to write expenses down.
    if (getMoneySettings(db).remind) {
      await askToNotify();
      await syncReminders(db).catch(() => {});
    }
    goBack();
  };

  return (
    <TaskScreen
      room="money"
      title={`Plan ${name}`}
      wall={
        <View className="pb-3">
          <Text className="text-center text-body text-foreground">
            {name === 'the month' ? 'This month' : name} needs about
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.2}
            className="text-center font-display text-[38px] leading-[46px] text-foreground"
          >
            {formatRupees(total)}
          </Text>
          {/* The keyboard needs that room. */}
          {!typing && (
            <View aria-hidden className="pt-1.5">
              <View className="flex-row px-4">
                <OnShelf>
                  <EnvelopeArt
                    of="fixed"
                    label={formatRupees(fixedTotal)}
                    empty={fixedTotal === 0}
                  />
                </OnShelf>
                <OnShelf>
                  <EnvelopeArt of="month" label={formatRupees(extra)} empty={extra === 0} />
                </OnShelf>
                <OnShelf>
                  <EnvelopeArt of="everyday" label={formatRupees(daily)} empty={daily === 0} />
                </OnShelf>
              </View>
              <View
                className="mx-3 h-3 rounded border-2 border-foreground"
                style={{ backgroundColor: rooms.money.shades[0] }}
              />
              <View className="flex-row px-4 pt-1">
                {['Fixed', name === 'the month' ? 'This month' : `Only ${name}`, 'Everyday'].map(
                  (label) => (
                    <Text
                      key={label}
                      maxFontSizeMultiplier={1.1}
                      className="flex-1 text-center font-semibold text-meta text-foreground"
                    >
                      {label}
                    </Text>
                  ),
                )}
              </View>
            </View>
          )}
        </View>
      }
      footer={
        <>
          {missing && <Text className="text-center text-sub text-muted">{missing}</Text>}
          <Button
            label={total > 0 ? `Set ${formatRupees(total)} for ${name}` : `Set the budget`}
            main
            disabled={missing !== null}
            onPress={save}
          />
        </>
      }
    >
      <Part
        title="Fixed"
        line={
          fixed.length > 0
            ? 'From your regular payments'
            : 'Rent, milk and bills that repeat can be added in Regulars'
        }
      />
      {fixed.length > 0 && (
        <Tile className="px-3.5 py-1.5">
          {fixed.map((f) => (
            <View key={f.id} className="flex-row items-center gap-3 py-1.5">
              <View className="flex-1">
                <Text className="text-body text-foreground">{f.name}</Text>
                <Text className="text-meta text-muted">{f.when}</Text>
              </View>
              <Text className="font-semibold text-body text-foreground">
                {formatRupees(f.amount)}
              </Text>
            </View>
          ))}
        </Tile>
      )}

      <Part
        title={`Only ${name === 'the month' ? 'this month' : name}`}
        line="What doesn’t come every month?"
      />
      {rows.map((r) => (
        <Tile key={r.key} className="flex-row items-center gap-1 py-2 pl-3.5 pr-1">
          {r.own ? (
            <TextInput
              accessibilityLabel="What is it for?"
              autoFocus
              value={r.name}
              onChangeText={(text) => change(r.key, { name: text })}
              placeholder="What is it for?"
              placeholderTextColor={colors.muted}
              selectionColor={colors.foreground}
              keyboardAppearance="light"
              maxLength={40}
              className="min-h-12 min-w-0 flex-1 font-semibold text-title text-foreground outline-none"
            />
          ) : (
            <Lines title={r.name} lines={[r.day && formatDay(r.day)]} />
          )}
          <Rupees
            label={`How much for ${r.name.trim() || 'this'}`}
            value={r.typed}
            onChange={(typed) => change(r.key, { typed })}
            autoFocus={r.id === undefined && !r.own}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Take ${r.name.trim() || 'this'} off`}
            onPress={() => setRows(rows.filter((x) => x.key !== r.key))}
            className="h-12 w-11 items-center justify-center active:opacity-60"
          >
            <Icon name="close" size={18} color={colors.muted} />
          </Pressable>
        </Tile>
      ))}
      {festivals.length > 0 && (
        <Text className="px-0.5 pt-1 font-semibold text-sub text-muted">From Devotion</Text>
      )}
      {festivals.map((o) => (
        <Tile
          key={o.id}
          color={rooms.devotion.tint}
          accessibilityLabel={`Keep money aside for ${o.name}, ${formatDay(o.day)}`}
          onPress={() => add({ name: o.name, many: true, occasionId: o.id, day: o.day })}
          className="flex-row items-center gap-3 py-2 pl-3 pr-3.5"
        >
          <Lamp on size={34} />
          <Lines title={o.name} lines={[formatDay(o.day)]} />
          <Text className="font-semibold text-body text-foreground">Add</Text>
        </Tile>
      ))}
      <Wrap>
        {ideas.map((i) => (
          <Button
            key={i.name}
            label={i.name}
            size="small"
            onPress={() => add({ name: i.name, many: i.many, occasionId: null })}
          />
        ))}
        <Button
          label="Something else"
          size="small"
          onPress={() => add({ name: '', own: true, many: false, occasionId: null })}
        />
      </Wrap>

      <Part title="Everyday" line="Groceries, travel, eating out and the rest" />
      <Tile className="flex-row items-center gap-3 py-2 pl-3.5 pr-2">
        <Text className="flex-1 text-sub text-muted">
          {spentBefore > 0
            ? `It was ${formatRupees(spentBefore)} in ${shortName(before) === 'the month' ? 'the month before' : shortName(before)}`
            : 'For the whole month'}
        </Text>
        <Rupees label="Everyday money for the month" value={everyday} onChange={setEveryday} big />
      </Tile>
    </TaskScreen>
  );
}

const OnShelf = ({ children }: { children: ReactNode }) => (
  <View className="flex-1 items-center">{children}</View>
);

const Part = ({ title, line }: { title: string; line: string }) => (
  <View className="px-0.5 pt-1.5">
    <Text accessibilityRole="header" className="font-semibold text-title text-foreground">
      {title}
    </Text>
    <Text className="text-sub text-muted">{line}</Text>
  </View>
);

type RupeesProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  big?: boolean;
};

/** A small place for an amount, at the end of a row. */
const Rupees = ({ label, value, onChange, autoFocus, big }: RupeesProps) => (
  <View
    className={`flex-row items-center rounded-[13px] bg-background pl-3 ${big ? 'w-[136px]' : 'w-[112px]'}`}
  >
    <Text aria-hidden className="font-semibold text-title text-foreground">
      ₹
    </Text>
    <TextInput
      accessibilityLabel={`${label}, in rupees`}
      autoFocus={autoFocus}
      value={value}
      onChangeText={(text) => onChange(text.replace(/[^\d.]/g, ''))}
      placeholder="0"
      placeholderTextColor={colors.muted}
      selectionColor={colors.foreground}
      keyboardAppearance="light"
      keyboardType="decimal-pad"
      maxLength={9}
      className={`min-h-12 min-w-0 flex-1 px-1.5 font-semibold text-foreground outline-none ${big ? 'text-[20px]' : 'text-title'}`}
    />
  </View>
);
