import Constants from 'expo-constants';
import { router } from 'expo-router';

import { DIETS } from '@/features/meals/constants';
import { dietLabels } from '@/features/meals/labels';
import { getLastBackup } from '@/shared/backup/last';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay } from '@/shared/lib/dates';
import { getDiet, setDiet } from '@/shared/profile/diet';
import { Choices, Section } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Row } from '@/shared/ui/tile';

const options = DIETS.map((value) => ({ value, label: dietLabels[value] }));

export function SettingsScreen() {
  const db = useDb();
  const diet = useQuery(getDiet);
  const { at: backupAt } = useQuery(getLastBackup);

  return (
    <TaskScreen room="hall" title="Settings">
      <Section label="I eat" hint="Meals only shows dishes that fit.">
        <Choices label="I eat" options={options} value={diet} onChange={(d) => setDiet(db, d)} />
      </Section>
      <Row
        title="Reminders"
        lines={['Medicines, chores, water and dates']}
        onPress={() => router.push('/reminder-settings')}
      />
      <Section
        label="Your data"
        hint="Everything is stored encrypted on this phone and is never sent anywhere."
      />
      <Row
        title="Backup"
        lines={[backupAt ? `Last saved on ${formatDay(dayKey(new Date(backupAt)))}` : 'Never saved']}
        onPress={() => router.push('/backup')}
      />
      <Text className="text-meta text-muted">Nilayam {Constants.expoConfig?.version ?? ''}</Text>
    </TaskScreen>
  );
}
