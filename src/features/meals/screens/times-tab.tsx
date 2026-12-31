import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDays, formatTime } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { Toggle } from '@/shared/ui/toggle';
import { WeekdayPicker } from '@/shared/ui/weekday-picker';

import {
  addSnackSlot,
  getSlots,
  MAX_SNACK_SLOTS,
  removeSlot,
  updateSlot,
  type Slot,
} from '../plan/slots';

/** When you eat, and on which days. Snacks can have several times. */
export function TimesTab() {
  const db = useDb();
  const slots = useQuery(getSlots);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [open, setOpen] = useState(false);
  // The one whose days are showing.
  const [expanded, setExpanded] = useState<string | null>(null);
  const snacks = slots.filter((s) => s.mealType === 'snack').length;

  return (
    <>
      <Text className="px-1 text-sub text-muted">Tap a time to change it, or a name for its days.</Text>
      {slots.map((slot) => (
        <SlotTile
          key={slot.id}
          slot={slot}
          expanded={slot.id === expanded}
          onDays={() => setExpanded(slot.id === expanded ? null : slot.id)}
          onTime={() => {
            setEditing(slot);
            setOpen(true);
          }}
        />
      ))}
      {snacks < MAX_SNACK_SLOTS ? (
        <Button label="Add another snack time" onPress={() => addSnackSlot(db)} />
      ) : (
        <Text className="text-center text-body text-muted">
          {MAX_SNACK_SLOTS} snack times is the most you can have.
        </Text>
      )}
      {editing && (
        <TimeSheet
          key={`${editing.id}:${editing.minuteOfDay}`}
          open={open}
          name={editing.name}
          value={editing.minuteOfDay}
          onClose={() => setOpen(false)}
          onSave={(minuteOfDay) => {
            updateSlot(db, editing.id, { minuteOfDay });
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

type SlotTileProps = { slot: Slot; expanded: boolean; onDays: () => void; onTime: () => void };

function SlotTile({ slot, expanded, onDays, onTime }: SlotTileProps) {
  const db = useDb();
  const { id, name, enabled, daysMask, minuteOfDay, mealType } = slot;
  const days = enabled ? formatDays(daysMask) : 'Off';
  const canOpen = enabled || mealType === 'snack';
  return (
    <Tile className="gap-3 px-3.5 py-2.5">
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${days}`}
          accessibilityHint={enabled ? 'Shows the days' : undefined}
          accessibilityState={{ expanded }}
          disabled={!canOpen}
          onPress={onDays}
          className="min-h-11 flex-1 justify-center active:opacity-60"
        >
          <Text className="font-semibold text-title text-foreground">{name}</Text>
          <View className="flex-row items-center gap-1">
            <Text className="shrink text-sub text-muted">{days}</Text>
            {canOpen && (
              <View className={expanded ? 'rotate-180' : ''}>
                <Icon name="down" size={16} />
              </View>
            )}
          </View>
        </Pressable>
        {enabled && (
          <Button
            label={formatTime(minuteOfDay)}
            accessibilityLabel={`${name} time, ${formatTime(minuteOfDay)}`}
            size="small"
            onPress={onTime}
          />
        )}
        <Toggle label={name} value={enabled} onChange={(on) => updateSlot(db, id, { enabled: on })} />
      </View>
      {expanded && enabled && (
        <WeekdayPicker
          label={name}
          value={daysMask}
          onChange={(mask) => updateSlot(db, id, { daysMask: mask })}
        />
      )}
      {expanded && mealType === 'snack' && !enabled && (
        <Button
          label={`Remove ${name.toLowerCase()}`}
          size="small"
          onPress={() => removeSlot(db, id)}
        />
      )}
    </Tile>
  );
}
