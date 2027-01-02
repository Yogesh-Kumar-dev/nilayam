import { Redirect } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';

import { callFamily, getFamilyName } from '@/features/family/family-name';
import { useQuery } from '@/shared/db/use-query';
import { useToday } from '@/shared/lib/use-today';
import { sendPicture } from '@/shared/picture/device';
import { Button } from '@/shared/ui/button';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { ToggleRow } from '@/shared/ui/toggle';

import { NotePicture } from '../components/note-picture';
import { getNote, itemsToSend, titleOf } from '../notes';

/** The note as a picture, to see first and then send to whoever is going. */
export function SendNoteScreen({ id }: { id?: number }) {
  const today = useToday();
  const picture = useRef<ComponentRef<typeof View>>(null);
  const [medicines, setMedicines] = useState(false);
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  const { note, family } = useQuery((d) => ({
    note: id === undefined ? undefined : getNote(d, id),
    family: getFamilyName(d),
  }));
  if (!note) return <Redirect href={{ pathname: '/household', params: { tab: 'shopping' } }} />;
  const items = itemsToSend(note, medicines);
  const send = async () => {
    setState('busy');
    try {
      await sendPicture(picture, titleOf(note));
      setState('ready');
    } catch {
      setState('failed');
    }
  };
  return (
    <TaskScreen
      room="household"
      title="Send the note"
      footer={
        <>
          {state === 'failed' && (
            <Text accessibilityLiveRegion="polite" className="text-center text-sub text-alert">
              The picture couldn’t be made. Try again.
            </Text>
          )}
          <Button
            label="Send"
            icon="send"
            main
            disabled={state === 'busy' || items.length === 0}
            onPress={send}
          />
        </>
      }
    >
      {/* The corners are only for here. The picture itself is square. */}
      <View className="overflow-hidden rounded-[20px]">
        <NotePicture
          ref={picture}
          note={note}
          items={items}
          today={today}
          home={family ? callFamily(family) : 'Nilayam'}
        />
      </View>
      <Text className="px-1 text-center text-sub text-muted">This is the picture they get.</Text>
      {note.items.some((i) => i.medicineId !== null && !i.got) && (
        <ToggleRow
          label="Show medicines"
          detail={medicines ? 'Whoever gets it sees their names' : 'They’re left off the picture'}
          value={medicines}
          onChange={setMedicines}
        />
      )}
    </TaskScreen>
  );
}
