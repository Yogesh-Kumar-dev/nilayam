import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { countDays, formatTime } from '@/shared/lib/dates';
import { Pill } from '@/shared/ui/pill';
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
  const snacks = slots.filter((s) => s.mealType === 'snack').length;

  return (
    <View className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        {slots.map((slot, i) => (
          <SlotRow
            key={slot.id}
            slot={slot}
            first={i === 0}
            onTime={() => {
              setEditing(slot);
              setOpen(true);
            }}
          />
        ))}
        <View className="border-t border-line p-4">
          {snacks < MAX_SNACK_SLOTS ? (
            <Pill label="Add a snack time" onPress={() => addSnackSlot(db)} />
          ) : (
            <Text className="text-center text-body text-muted">
              {MAX_SNACK_SLOTS} snack times is the most you can have.
            </Text>
          )}
        </View>
      </ScrollView>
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
    </View>
  );
}

function SlotRow({ slot, first, onTime }: { slot: Slot; first: boolean; onTime: () => void }) {
  const db = useDb();
  const count = countDays(slot.daysMask);
  return (
    <View className={`gap-3 p-4 ${first ? '' : 'border-t border-line'}`}>
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-body font-semibold text-foreground">{slot.name}</Text>
          <Text className="text-body text-muted">
            {!slot.enabled
              ? 'Off'
              : count === 7
                ? 'Every day'
                : `${count} ${count === 1 ? 'day' : 'days'} a week`}
          </Text>
        </View>
        {slot.enabled && (
          <Pill
            label={formatTime(slot.minuteOfDay)}
            accessibilityLabel={`${slot.name} time, ${formatTime(slot.minuteOfDay)}`}
            size="small"
            onPress={onTime}
          />
        )}
        <Toggle
          label={slot.name}
          value={slot.enabled}
          onChange={(enabled) => updateSlot(db, slot.id, { enabled })}
        />
      </View>
      {slot.enabled && (
        <WeekdayPicker
          label={slot.name}
          value={slot.daysMask}
          onChange={(daysMask) => updateSlot(db, slot.id, { daysMask })}
        />
      )}
      {slot.mealType === 'snack' && !slot.enabled && (
        <Pill
          label="Remove"
          accessibilityLabel={`Remove ${slot.name}`}
          size="small"
          className="self-start"
          onPress={() => removeSlot(db, slot.id)}
        />
      )}
    </View>
  );
}
