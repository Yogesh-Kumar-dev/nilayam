import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime, WEEKDAYS } from '@/shared/lib/dates';
import { Pill } from '@/shared/ui/pill';
import { ScreenHeader } from '@/shared/ui/screen-header';
import { Toggle } from '@/shared/ui/toggle';

import { TimeSheet } from '../components/time-sheet';
import {
  addSnackSlot,
  daysCount,
  getSlots,
  isOnDay,
  MAX_SNACK_SLOTS,
  removeSlot,
  toggleDay,
  updateSlot,
  type Slot,
} from '../plan/slots';

/** When you eat, and on which days. Snacks can have several times. */
export function MealTimesScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const slots = useQuery(getSlots);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [open, setOpen] = useState(false);
  const snacks = slots.filter((s) => s.mealType === 'snack').length;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Meal times" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {slots.map((slot) => (
          <SlotRow
            key={slot.id}
            slot={slot}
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

function SlotRow({ slot, onTime }: { slot: Slot; onTime: () => void }) {
  const db = useDb();
  const count = daysCount(slot);
  return (
    <View className="gap-3 border-t border-line p-4">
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
        <View className="flex-row justify-between">
          {WEEKDAYS.map((name, weekday) => {
            const on = isOnDay(slot, weekday);
            return (
              <Pressable
                key={name}
                accessibilityRole="checkbox"
                accessibilityLabel={`${slot.name} on ${name}`}
                // The last day can't be removed: the switch turns it off.
                disabled={on && count === 1}
                accessibilityState={{ checked: on, disabled: on && count === 1 }}
                hitSlop={3}
                onPress={() => updateSlot(db, slot.id, { daysMask: toggleDay(slot, weekday) })}
                className={`h-10 w-10 items-center justify-center rounded-full border active:opacity-80 ${
                  on ? 'border-foreground bg-foreground' : 'border-outline'
                }`}
              >
                <Text
                  className={`text-body font-semibold ${on ? 'text-background' : 'text-foreground'}`}
                >
                  {name[0]}
                </Text>
              </Pressable>
            );
          })}
        </View>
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
