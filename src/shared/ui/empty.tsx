import { View } from 'react-native';

import { Button } from './button';
import { Text } from './text';

type Props = { title: string; text: string; action?: { label: string; onPress: () => void } };

export function Empty({ title, text, action }: Props) {
  return (
    <View className="items-center px-6 pt-10">
      <Text className="text-center font-display text-heading text-foreground">{title}</Text>
      <Text className="mb-5 mt-1 text-center text-body text-muted">{text}</Text>
      {action && <Button label={action.label} main onPress={action.onPress} className="self-stretch" />}
    </View>
  );
}
