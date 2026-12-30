import { Text, View } from 'react-native';

import { Toggle } from './toggle';

type Props = {
  label: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

export function ToggleRow({ label, detail, value, onChange }: Props) {
  return (
    <View className="flex-row items-center gap-3 border-b border-line p-4">
      <View className="flex-1">
        <Text className="text-body font-semibold text-foreground">{label}</Text>
        <Text className="text-body text-muted">{detail}</Text>
      </View>
      <Toggle label={label} value={value} onChange={onChange} />
    </View>
  );
}
