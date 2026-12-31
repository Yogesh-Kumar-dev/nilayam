import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '@/shared/db/use-query';
import { Zoomable } from '@/shared/papers/zoomable';
import { ScreenHeader } from '@/shared/ui/screen-header';

import { getNote, getNotePhoto } from '../notes';

export function NotePhotoScreen({ id = 0 }: { id?: number }) {
  const { bottom, top } = useSafeAreaInsets();
  const { note, data } = useQuery((d) => ({ note: getNote(d, id), data: getNotePhoto(d, id) }));
  if (!note || !data) return <Redirect href="/family" />;
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      <ScreenHeader title={note.title} />
      <Zoomable data={data} label={note.title} />
    </View>
  );
}
