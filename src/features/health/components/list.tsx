import { Pressable, Text, View } from 'react-native';

export const GroupTitle = ({ label }: { label: string }) => (
  <Text accessibilityRole="header" className="border-b border-line px-4 pb-2 pt-5 text-meta text-muted">
    {label}
  </Text>
);

type RowProps = {
  title: string;
  lines: (string | null)[];
  side?: string | null;
  quiet?: boolean;
  onPress: () => void;
};

export function Row({ title, lines, side, quiet, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-line px-4 py-3.5 active:opacity-60"
    >
      <View className="flex-1">
        <Text className={`text-body font-semibold ${quiet ? 'text-muted' : 'text-foreground'}`}>
          {title}
        </Text>
        {lines.map((line) =>
          line ? (
            <Text key={line} className="text-body text-muted">
              {line}
            </Text>
          ) : null,
        )}
      </View>
      {side && <Text className="text-body text-muted">{side}</Text>}
    </Pressable>
  );
}
