import { useState } from 'react';
import { View } from 'react-native';

import { copyText } from '@/shared/vault/device';

import { IconButton } from './icon-button';
import { Text } from './text';
import { Tile } from './tile';

/** Something people often need to paste elsewhere. */
export function CopyTile({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Tile className="min-h-[66px] flex-row items-center gap-2 rounded-2xl py-2.5 pl-3.5 pr-2.5">
      <View className="flex-1">
        <Text className="text-meta text-muted">{label}</Text>
        <Text className="font-semibold text-title text-foreground">{value}</Text>
      </View>
      <IconButton
        icon={copied ? 'check' : 'copy'}
        label={`Copy ${label.toLowerCase()}`}
        onPress={async () => {
          await copyText(value);
          setCopied(true);
        }}
      />
    </Tile>
  );
}
