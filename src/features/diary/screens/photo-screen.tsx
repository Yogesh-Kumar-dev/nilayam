import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDay } from '@/shared/lib/dates';
import { Zoomable } from '@/shared/papers/zoomable';
import { DeleteButton } from '@/shared/ui/form';
import { goBack, ScreenHeader } from '@/shared/ui/screen-header';

import { getPhoto, savePhoto } from '../pages';

export function DiaryPhotoScreen({ day = '' }: { day?: string }) {
  const db = useDb();
  const { bottom, top } = useSafeAreaInsets();
  const data = useQuery((d) => getPhoto(d, day));
  if (!data) return <Redirect href="/diary" />;
  const title = formatDay(day);
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top }}>
      <ScreenHeader title={title} />
      <Zoomable data={data} label={`Photo of ${title}`} />
      <View className="px-4 pt-3" style={{ paddingBottom: Math.max(bottom + 8, 20) }}>
        <DeleteButton
          label="Take the photo off"
          onDelete={() => {
            goBack();
            savePhoto(db, day, null);
          }}
        />
      </View>
    </View>
  );
}
