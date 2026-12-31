import { useEffect, useEffectEvent } from 'react';
import { Modal, Pressable, useWindowDimensions } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { rooms } from '@/shared/theme/colors';
import { DEITY_SCENE, DeityScene } from '@/shared/ui/characters/deity-scene';
import { MOMENT_MS } from '@/shared/ui/characters/deity-types';
import { Text } from '@/shared/ui/text';

import { getReminderSettings } from '../settings';

const words = {
  bless: { title: 'శుభమస్తు', note: 'May all be well' },
  feast: { title: 'That’s your goal', note: 'All of today’s water is done' },
};

type Props = { moment: keyof typeof words; onClose: () => void };

/** Fills the screen for a few seconds, or until it is tapped. */
export function Blessing({ moment, onClose }: Props) {
  const { deity } = useQuery(getReminderSettings);
  const { width } = useWindowDimensions();
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(() => close(), MOMENT_MS[moment]);
    return () => clearTimeout(timer);
  }, [moment]);

  const { title, note } = words[moment];
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${note}`}
        accessibilityHint="Closes this"
        onPress={onClose}
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: rooms.health.walls[moment === 'bless' ? 0 : 1] }}
      >
        <DeityScene
          name={deity}
          scale={Math.min(1.1, (width - 40) / DEITY_SCENE.width)}
          moment={moment}
        />
        <Text className="pt-24 text-center font-display text-[30px] leading-[42px] text-foreground">
          {title}
        </Text>
        <Text className="text-center text-title text-foreground">{note}</Text>
      </Pressable>
    </Modal>
  );
}
