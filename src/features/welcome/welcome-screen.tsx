import { Redirect, router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { callFamily } from '@/features/family/family-name';
import { pickBackup } from '@/shared/backup/backup';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { isNew } from '@/shared/profile/welcome';
import { colors, rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { FrontDoor } from './front-door';
import { moveIn } from './move-in';

/** On this lavender wall, fields and quiet buttons are white. */
const wall = { ...rooms.hall, tint: colors.background };
type Step = 'door' | 'names' | 'cook';
const BEFORE: Record<Step, Step | null> = { door: null, names: 'door', cook: 'names' };

/** The first time Nilayam is opened: who you are, and whether you cook. Nothing else is asked. */
export function WelcomeScreen() {
  const db = useDb();
  const waiting = useQuery(isNew);
  const [step, setStep] = useState<Step>('door');
  const [name, setName] = useState('');
  const [family, setFamily] = useState('');
  const before = BEFORE[step];

  useEffect(() => {
    if (!before) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(before);
      return true;
    });
    return () => back.remove();
  }, [before]);

  if (!waiting) return <Redirect href="/" />;
  if (step === 'door') return <Door onEnter={() => setStep('names')} />;
  if (step === 'names') {
    return (
      <Question
        title="What’s your name?"
        onBack={() => setStep('door')}
        footer={
          <Button
            label="Next"
            main
            disabled={!name.trim() || !family.trim()}
            onPress={() => setStep('cook')}
          />
        }
      >
        <Field
          label="Your name"
          value={name}
          onChange={setName}
          placeholder="What your family calls you"
          maxLength={30}
        />
        <Field
          label="Family name"
          value={family}
          onChange={setFamily}
          placeholder="Your surname"
          maxLength={30}
        />
      </Question>
    );
  }
  return (
    <Question
      title={`Do you cook for ${callFamily(family.trim())}?`}
      onBack={() => setStep('names')}
    >
      <View className="flex-row gap-3 pt-3">
        {[true, false].map((cooks) => (
          <Pressable
            key={String(cooks)}
            accessibilityRole="button"
            onPress={() => moveIn(db, { name, family, cooks })}
            className="h-[270px] flex-1 items-center justify-center rounded-b-[22px] rounded-t-[100px] bg-background pt-10 active:opacity-70"
          >
            <Text className="font-display text-display text-foreground">
              {cooks ? 'Yes' : 'No'}
            </Text>
          </Pressable>
        ))}
      </View>
    </Question>
  );
}

function Door({ onEnter }: { onEnter: () => void }) {
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const restore = async () => {
    const file = await pickBackup().catch(() => null);
    if (file) router.push({ pathname: '/backup', params: file });
  };
  return (
    <RoomContext value={wall}>
      <ScrollView
        style={{ backgroundColor: wall.accent }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: top + 28,
          paddingBottom: Math.max(bottom + 8, 20),
        }}
        contentContainerClassName="justify-between gap-5 px-5"
      >
        <View className="items-center">
          <Text
            accessibilityRole="header"
            className="font-display text-display text-foreground"
          >
            Nilayam
          </Text>
          <Text aria-hidden className="font-semibold text-heading text-foreground">
            నిలయం
          </Text>
        </View>
        <View className="items-center">
          {/* Smaller on a short phone, so the button is always in view. */}
          <FrontDoor width={Math.min(width - 24, height * 0.46, 420)} />
        </View>
        <View className="gap-2.5">
          <Button label="Come in" main onPress={onEnter} />
          <Button label="I have a backup" onPress={restore} />
        </View>
      </ScrollView>
    </RoomContext>
  );
}

type QuestionProps = {
  title: string;
  onBack: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

function Question({ title, onBack, footer, children }: QuestionProps) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <RoomContext value={wall}>
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, backgroundColor: wall.accent, paddingTop: top + 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          className="ml-2 h-12 w-12 items-center justify-center active:opacity-60"
        >
          <Icon name="back" size={26} />
        </Pressable>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-3 px-4 pb-4 pt-2"
        >
          <Text
            accessibilityRole="header"
            className="pb-4 text-center font-display text-name text-foreground"
          >
            {title}
          </Text>
          {children}
        </ScrollView>
        {footer && (
          <View className="px-4 pt-3" style={{ paddingBottom: Math.max(bottom + 8, 20) }}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </RoomContext>
  );
}
