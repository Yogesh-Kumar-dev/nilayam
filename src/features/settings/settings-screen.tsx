import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DIETS } from '@/features/meals/constants';
import { dietLabels } from '@/features/meals/labels';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet, setDiet } from '@/shared/profile/diet';
import { Choices, Section } from '@/shared/ui/form';
import { LinkRow } from '@/shared/ui/link-row';
import { ScreenHeader } from '@/shared/ui/screen-header';

const options = DIETS.map((value) => ({ value, label: dietLabels[value] }));

export function SettingsScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const diet = useQuery(getDiet);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Settings" />
      <ScrollView>
        <Section label="I eat" hint="Meals only shows dishes that fit.">
          <Choices label="I eat" options={options} value={diet} onChange={(d) => setDiet(db, d)} />
        </Section>
        <LinkRow label="Reminders" last onPress={() => router.push('/reminder-settings')} />
        <Section label="Your data" hint="Everything is stored encrypted on this phone and is never sent anywhere.">
          <Text className="text-meta text-muted">
            Nilayam {Constants.expoConfig?.version ?? ''}
          </Text>
        </Section>
      </ScrollView>
    </View>
  );
}
