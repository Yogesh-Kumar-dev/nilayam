import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/shared/theme/colors';

import { Icon } from './icon';
import { Pill } from './pill';
import { ScreenHeader } from './screen-header';

type FormScreenProps = {
  title: string;
  saveLabel: string;
  /** What is still needed. Shown above the button, which waits for it. */
  missing: string | null;
  onSave: () => void;
  children: ReactNode;
};

export function FormScreen({ title, saveLabel, missing, onSave, children }: FormScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}
    >
      <ScreenHeader title={title} />
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <View
        className="border-t border-line px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {missing && <Text className="mb-3 text-center text-body text-muted">{missing}</Text>}
        <Pill label={saveLabel} filled disabled={missing !== null} onPress={onSave} />
      </View>
    </KeyboardAvoidingView>
  );
}

type SectionProps = { label: string; hint?: string; children: ReactNode };

export function Section({ label, hint, children }: SectionProps) {
  return (
    <View className="border-b border-line px-4 py-4">
      <Text className="text-body font-semibold text-foreground">{label}</Text>
      {hint && <Text className="text-body text-muted">{hint}</Text>}
      <View className="mt-3">{children}</View>
    </View>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  number?: boolean;
};

export function Field({ label, value, onChange, placeholder, multiline, number }: FieldProps) {
  return (
    <View className="border-b border-line px-4 pb-1 pt-4">
      <Text className="text-body font-semibold text-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        selectionColor={colors.foreground}
        keyboardAppearance="dark"
        maxLength={multiline ? 500 : 60}
        multiline={multiline}
        keyboardType={number ? 'number-pad' : 'default'}
        className="min-h-11 py-2.5 text-body text-foreground outline-none"
      />
    </View>
  );
}

type ChoicesProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
};

/** One of a few. */
export function Choices<T extends string>({ label, options, value, onChange }: ChoicesProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row flex-wrap gap-2">
      {options.map((o) => (
        <Pill
          key={o.value}
          label={o.label}
          size="small"
          filled={o.value === value}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.value === value }}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

type ValueRowProps = { label: string; value: string; onPress: () => void };

export function ValueRow({ label, value, onPress }: ValueRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="h-14 flex-row items-center justify-between border-b border-line px-4 active:opacity-60"
    >
      <Text className="text-body font-semibold text-foreground">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        <Text className="text-body text-muted">{value}</Text>
        <Icon name="forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}

/** Asks for a second tap before deleting. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <Pill
      label={sure ? 'Tap again to delete' : label}
      onPress={() => (sure ? onDelete() : setSure(true))}
    />
  );
}
