import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { DEITIES, deityLabels, type DeityName } from '@/shared/ui/characters/cast';
import { DeityFigure, StillDeity } from '@/shared/ui/characters/deity';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { changeReminderSettings, getReminderSettings } from '../settings';

const { accent, tint } = rooms.hall;

/** Chooses who comes when an alarm rings. */
export function WhoRemindsScreen() {
  const db = useDb();
  const [chosen, setChosen] = useState<DeityName>(() => getReminderSettings(db).deity);
  return (
    <TaskScreen
      room="hall"
      title="Who reminds you?"
      wall={
        <View className="items-center">
          <DeityFigure key={chosen} name={chosen} width={176} moment="nod" />
        </View>
      }
      footer={
        <Button
          label="Save"
          main
          onPress={() => {
            changeReminderSettings(db, { deity: chosen });
            goBack();
          }}
        />
      }
    >
      <Text className="pb-1 text-center text-body text-muted">
        For your chores, medicine and water.
      </Text>
      <View accessibilityRole="radiogroup" className="flex-row gap-2.5">
        {DEITIES.map((name) => (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={deityLabels[name]}
            accessibilityState={{ checked: chosen === name }}
            onPress={() => setChosen(name)}
            className="flex-1 items-center gap-1 rounded-b-2xl rounded-t-[56px] pb-2.5 pt-3 active:opacity-70"
            style={{ backgroundColor: chosen === name ? accent : tint }}
          >
            <StillDeity name={name} width={86} />
            <Text className={`text-sub text-foreground ${chosen === name ? 'font-semibold' : ''}`}>
              {deityLabels[name]}
            </Text>
          </Pressable>
        ))}
      </View>
    </TaskScreen>
  );
}
