import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { castOf, dresses, DRESSES, faceLabels, FACES, type Who } from '@/shared/ui/characters/cast';
import { Character, StillCharacter } from '@/shared/ui/characters/character';
import { useBeat } from '@/shared/ui/characters/use-beat';
import { Section } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { changeReminderSettings, getReminderSettings } from '../settings';

const { accent, tint } = rooms.hall;

/** Chooses who stands at the door when an alarm rings. */
export function WhoKnocksScreen() {
  const db = useDb();
  const [who, setWho] = useState<Who>(() => getReminderSettings(db).who);
  const beat = useBeat(true);
  return (
    <TaskScreen
      room="hall"
      title="Who knocks?"
      wall={
        <View className="items-center">
          <Character key={castOf(who).parts.back} who={who} width={176} pose="knock" beat={beat} />
        </View>
      }
      footer={
        <Button
          label="Save"
          main
          onPress={() => {
            changeReminderSettings(db, { who });
            goBack();
          }}
        />
      }
    >
      <Text className="pb-1 text-center text-body text-muted">
        They bring your chores, medicine and water.
      </Text>
      {[0, 3].map((from) => (
        <View key={from} accessibilityRole="radiogroup" className="flex-row gap-2.5">
          {FACES.slice(from, from + 3).map((face) => (
            <Pressable
              key={face}
              accessibilityRole="radio"
              accessibilityLabel={faceLabels[face]}
              accessibilityState={{ checked: who.face === face }}
              onPress={() => setWho({ ...who, face })}
              className="flex-1 items-center gap-1 rounded-b-2xl rounded-t-[56px] pb-2.5 pt-3 active:opacity-70"
              style={{ backgroundColor: who.face === face ? accent : tint }}
            >
              <View className="pl-2.5">
                <StillCharacter who={{ ...who, face }} width={86} />
              </View>
              <Text
                className={`text-sub text-foreground ${who.face === face ? 'font-semibold' : ''}`}
              >
                {faceLabels[face]}
              </Text>
            </Pressable>
          ))}
          {from > 0 && <View className="flex-1" />}
        </View>
      ))}
      {who.face === 'neighbour' && (
        <Section label="Her half saree">
          <View accessibilityRole="radiogroup" className="flex-row gap-2">
            {DRESSES.map((name) => {
              const { label, dress } = dresses[name];
              const on = who.dress === name;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  accessibilityState={{ checked: on }}
                  onPress={() => setWho({ ...who, dress: name })}
                  className="flex-1 items-center gap-1.5 rounded-2xl px-1 py-2.5 active:opacity-70"
                  style={{ backgroundColor: on ? accent : tint }}
                >
                  <View className="flex-row overflow-hidden rounded-b-md rounded-t-[17px] border-2 border-foreground">
                    <View style={{ width: 17, height: 34, backgroundColor: dress.skirt }} />
                    <View style={{ width: 9, height: 34, backgroundColor: dress.voni }} />
                    <View style={{ width: 8, height: 34, backgroundColor: dress.blouse }} />
                  </View>
                  <Text
                    className={`text-center text-fine text-foreground ${on ? 'font-semibold' : ''}`}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
      )}
    </TaskScreen>
  );
}
