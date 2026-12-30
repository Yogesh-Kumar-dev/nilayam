import { getRandomBytes } from 'expo-crypto';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Choices, Field, FormScreen, Section } from '@/shared/ui/form';
import { IconButton } from '@/shared/ui/icon-button';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';

import { Locked } from '../components/locked';
import { LOGIN_KINDS } from '../constants';
import { getLogin, kindLabels, makePassword, saveLogin, type LoginInput } from '../passwords';
import { useVault } from '../vault';

const KINDS = LOGIN_KINDS.map((value) => ({ value, label: kindLabels[value].one }));

export function PasswordForm({ id }: { id?: number }) {
  const db = useDb();
  const open = useVault((s) => s.open);
  const [login, setLogin] = useState<LoginInput | undefined>(() =>
    id === undefined
      ? { kind: 'website', name: '', username: '', password: '', note: '' }
      : getLogin(db, id),
  );
  // One you are typing is easier to get right when you can see it.
  const [hidden, setHidden] = useState(id !== undefined);
  if (!login) return <Redirect href="/digital" />;
  if (!open) {
    // What was typed is kept, so looking something up elsewhere loses nothing.
    return (
      <TaskScreen room="digital" title="Passwords">
        <Locked />
      </TaskScreen>
    );
  }

  const { kind, name, username, password, note } = login;
  const change = (next: Partial<LoginInput>) => setLogin({ ...login, ...next });
  return (
    <FormScreen
      room="digital"
      title={id === undefined ? 'Add a password' : 'Change password'}
      saveLabel="Save password"
      missing={!name.trim() ? 'Say what it is for.' : !password ? 'Add the password.' : null}
      onSave={() => {
        saveLogin(db, { kind, name, username, password, note }, Date.now(), id);
        goBack();
      }}
    >
      <Section label="What is it for?">
        <Choices label="What is it for?" options={KINDS} value={kind} onChange={(k) => change({ kind: k })} wide compact />
      </Section>
      <Field
        label={kind === 'app' ? 'App' : kind === 'bank' ? 'Bank or app' : 'Website'}
        value={name}
        onChange={(text) => change({ name: text })}
        placeholder="Its name"
      />
      <Field
        label="User name"
        value={username}
        onChange={(text) => change({ username: text })}
        placeholder="Or email, phone or customer number"
        maxLength={120}
        exact
      />
      <Field
        label="Password"
        value={password}
        onChange={(text) => change({ password: text })}
        placeholder="Type or paste it"
        maxLength={200}
        exact
        hidden={hidden}
        right={
          <IconButton
            icon={hidden ? 'eye' : 'eye-off'}
            label={hidden ? 'Show the password' : 'Hide the password'}
            onPress={() => setHidden(!hidden)}
          />
        }
      />
      <View className="flex-row">
        <Button
          label="Make a strong one"
          size="small"
          onPress={() => {
            change({ password: makePassword(getRandomBytes) });
            setHidden(false);
          }}
        />
      </View>
      <Field
        label="Note, if you want one"
        value={note}
        onChange={(text) => change({ note: text })}
        placeholder="Such as a hint or a date"
        multiline
      />
      {kind === 'bank' && (
        <Tile color={colors.caution} className="rounded-2xl px-3.5 py-3">
          <Text className="text-sub text-foreground">
            Keep your UPI PIN, card PIN and CVV out of here. No app needs you to save them.
          </Text>
        </Tile>
      )}
    </FormScreen>
  );
}
