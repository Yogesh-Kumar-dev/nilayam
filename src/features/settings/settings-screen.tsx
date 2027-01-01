import Constants from 'expo-constants';
import { router } from 'expo-router';
import { createdAt as madeAt, runtimeVersion as build } from 'expo-updates';
import { useState } from 'react';
import { View } from 'react-native';

import { getFamilyName } from '@/features/family/family-name';
import { ensureYou, getFamily } from '@/features/family/people';
import { Face } from '@/features/household/components/face';
import { getLastBackup } from '@/shared/backup/last';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addWidget, isSupported } from '@/shared/home/device';
import { dayKey, formatDay, formatTime, minuteOf } from '@/shared/lib/dates';
import { getCooks, setCooks } from '@/shared/profile/cook';
import { Section } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Row, Tile } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

export function SettingsScreen() {
  const db = useDb();
  const [help, setHelp] = useState(false);
  const you = useQuery(getFamily).you;
  const familyName = useQuery(getFamilyName);
  const cooks = useQuery(getCooks);
  const { at: backupAt } = useQuery(getLastBackup);

  return (
    <TaskScreen room="hall" title="Settings">
      <Tile
        accessibilityLabel={you ? `You, ${you.name}` : 'You'}
        onPress={() =>
          router.push({ pathname: '/edit-person', params: { id: String(ensureYou(db)) } })
        }
        className="flex-row items-center gap-3 p-2.5 pr-3.5"
      >
        <Face contact={you ?? { group: 'people', name: 'You', role: '' }} size={52} />
        <Lines
          title={you && you.name !== 'You' ? you.name : 'Who are you?'}
          lines={['Your name, photo and birthday']}
        />
        <Icon name="forward" size={18} />
      </Tile>
      <Row
        title="Family name"
        lines={[familyName || 'One name for the whole house']}
        onPress={() => router.push('/family-name')}
      />
      <ToggleRow
        label="Meals"
        detail={cooks ? 'On, as you cook' : 'Off. Turn it on if you cook'}
        value={cooks}
        onChange={(on) => setCooks(db, on)}
      />
      <Row
        title="Reminders"
        lines={['Medicines, chores, water and dates']}
        onPress={() => router.push('/reminder-settings')}
      />
      {isSupported && (
        <Row
          title="Home screen widget"
          lines={[cooks ? 'The next meal, and a button for water' : 'A button for water']}
          onPress={() => {
            if (!addWidget()) setHelp(true);
          }}
        />
      )}
      {help && (
        <Text className="px-1 text-sub text-muted">
          Hold an empty part of your home screen, tap Widgets, and look for Nilayam.
        </Text>
      )}
      <Section
        label="Your data"
        hint="Everything is stored encrypted on this phone and is never sent anywhere."
      />
      <Row
        title="Backup"
        lines={[
          backupAt ? `Last saved on ${formatDay(dayKey(new Date(backupAt)))}` : 'Never saved',
        ]}
        onPress={() => router.push('/backup')}
      />
      <View className="pt-1">
        <Text className="text-meta text-muted">Nilayam {Constants.expoConfig?.version ?? ''}</Text>
        {madeAt && (
          <Text className="text-meta text-muted">
            This copy is from {formatDay(dayKey(madeAt))}, {formatTime(minuteOf(madeAt.getTime()))}
          </Text>
        )}
        {build ? <Text className="text-meta text-muted">Build {build.slice(0, 7)}</Text> : null}
      </View>
    </TaskScreen>
  );
}
