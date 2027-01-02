import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';

import type { RoomName } from '@/shared/theme/colors';
import { colors } from '@/shared/theme/colors';

import { Button } from './button';
import { Chip } from './chip';
import { Icon } from './icon';
import { TaskScreen } from './task-screen';
import { Text } from './text';
import { Lines, Tile } from './tile';

type FormScreenProps = {
  room: RoomName;
  title: string;
  saveLabel: string;
  /** What is still needed. Shown above the button, which waits for it. */
  missing: string | null;
  onSave: () => void;
  children: ReactNode;
};

export function FormScreen({ room, title, saveLabel, missing, onSave, children }: FormScreenProps) {
  return (
    <TaskScreen
      room={room}
      title={title}
      footer={
        <>
          {missing && <Text className="text-center text-sub text-muted">{missing}</Text>}
          <Button label={saveLabel} main disabled={missing !== null} onPress={onSave} />
        </>
      }
    >
      {children}
    </TaskScreen>
  );
}

type SectionProps = { label: string; hint?: string; action?: ReactNode; children?: ReactNode };

export function Section({ label, hint, action, children }: SectionProps) {
  return (
    <View className="gap-2.5 pt-1.5">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="font-semibold text-body text-foreground">{label}</Text>
          {hint && <Text className="text-sub text-muted">{hint}</Text>}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

const EXACT = {
  autoCapitalize: 'none',
  autoCorrect: false,
  autoComplete: 'off',
  spellCheck: false,
  importantForAutofill: 'no',
} as const;

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  /** With room for many lines from the start. */
  tall?: boolean;
  number?: boolean;
  /** A number that can have a half in it. */
  decimal?: boolean;
  phone?: boolean;
  /** Kept exactly as typed: no capitals, corrections or suggestions. */
  exact?: boolean;
  /** Shows dots instead. */
  hidden?: boolean;
  maxLength?: number;
  /** Buttons at the end, such as an eye. */
  right?: ReactNode;
  className?: string;
};

export function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  tall,
  number,
  decimal,
  phone,
  exact,
  hidden,
  maxLength = multiline ? 500 : 60,
  right,
  className = '',
}: FieldProps) {
  return (
    <Tile
      className={`rounded-2xl pl-3.5 pt-2 ${right ? 'flex-row items-center gap-2 pr-2.5' : 'pr-3.5'} ${className}`}
    >
      <View className={right ? 'flex-1' : ''}>
      <Text aria-hidden className="text-meta text-muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        selectionColor={colors.foreground}
        keyboardAppearance="light"
        maxLength={maxLength}
        {...(exact && EXACT)}
        secureTextEntry={hidden}
        multiline={multiline}
        keyboardType={number ? 'number-pad' : decimal ? 'decimal-pad' : phone ? 'phone-pad' : 'default'}
        textAlignVertical={tall ? 'top' : 'auto'}
        className={`${tall ? 'min-h-[132px]' : 'min-h-9'} pb-2 pt-0.5 text-title text-foreground outline-none ${
          value ? 'font-semibold' : 'font-regular'
        }`}
      />
      </View>
      {/* Level with the whole tile, not only with the words. */}
      {right && <View className="-mt-2">{right}</View>}
    </Tile>
  );
}

/** Choices that wrap onto as many lines as they need. */
export const Wrap = ({ children }: { children: ReactNode }) => (
  <View className="flex-row flex-wrap gap-2">{children}</View>
);

type ChoicesProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  /** Shares one row equally. For two or three short ones. */
  wide?: boolean;
  /** Without the tick, where the words need all the room. */
  compact?: boolean;
};

/** One of a few. */
export function Choices<T extends string>({ label, options, value, onChange, wide, compact }: ChoicesProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className={`flex-row gap-2 ${wide ? '' : 'flex-wrap'}`}
    >
      {options.map((o) => (
        <Chip
          key={o.value}
          label={o.label}
          on={o.value === value}
          role="radio"
          wide={wide}
          compact={compact}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

type ValueRowProps = { label: string; value: string; onPress: () => void };

export function ValueRow({ label, value, onPress }: ValueRowProps) {
  return (
    <Tile onPress={onPress}>
      <Lines title={label} />
      <Text className="text-body text-muted">{value}</Text>
      <Icon name="forward" size={18} />
    </Tile>
  );
}

/** Asks for a second tap before deleting. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <Button
      label={sure ? 'Tap again to delete' : label}
      onPress={() => (sure ? onDelete() : setSure(true))}
    />
  );
}
