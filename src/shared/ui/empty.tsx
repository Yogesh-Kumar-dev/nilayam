import { Text, View } from 'react-native';

import { Pill } from './pill';

type Props = { title: string; text: string; action?: { label: string; onPress: () => void } };

export function Empty({ title, text, action }: Props) {
  return (
    <View className="items-center px-8 pt-16">
      <Text className="text-center text-title font-semibold text-foreground">{title}</Text>
      <Text className="mb-5 mt-1 text-center text-body text-muted">{text}</Text>
      {action && <Pill label={action.label} filled onPress={action.onPress} className="px-6" />}
    </View>
  );
}
