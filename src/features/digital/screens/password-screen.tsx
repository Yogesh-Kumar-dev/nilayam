import { Redirect, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { DeleteButton } from '@/shared/ui/form';
import { IconButton } from '@/shared/ui/icon-button';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';
import { copySecret, copyText } from '@/shared/vault/device';

import { Locked } from '../components/locked';
import { Secret, useReveal } from '../components/secret';
import { deleteLogin, getLogin } from '../passwords';
import { useVault } from '../vault';

export function PasswordScreen({ id }: { id?: number }) {
  const open = useVault((s) => s.open);
  if (id === undefined) return <Redirect href="/digital" />;
  return open ? (
    <Password id={id} />
  ) : (
    <TaskScreen room="digital" title="Passwords">
      <Locked />
    </TaskScreen>
  );
}

function Password({ id }: { id: number }) {
  const db = useDb();
  const login = useQuery((d) => getLogin(d, id));
  const { shown, toggle } = useReveal();
  const [copied, setCopied] = useState<'user' | 'password' | null>(null);
  if (!login) return <Redirect href="/digital" />;

  const { name, username, password, note, changedAt } = login;
  return (
    <TaskScreen
      room="digital"
      title={name}
      footer={
        <>
          <Button
            label="Change"
            main
            onPress={() => router.push({ pathname: '/edit-password', params: { id: String(id) } })}
          />
          <DeleteButton
            label="Delete"
            onDelete={() => {
              goBack();
              deleteLogin(db, id);
            }}
          />
        </>
      }
    >
      {username !== '' && (
        <Detail
          label="User name"
          right={
            <IconButton
              icon={copied === 'user' ? 'check' : 'copy'}
              label="Copy the user name"
              onPress={async () => {
                await copyText(username);
                setCopied('user');
              }}
            />
          }
        >
          <Text className="font-semibold text-title text-foreground">{username}</Text>
        </Detail>
      )}
      <Detail
        label={shown ? `Password, hides in ${shown.left}` : 'Password'}
        right={
          <>
            <IconButton
              icon={shown ? 'eye-off' : 'eye'}
              label={shown ? 'Hide the password' : 'Show the password'}
              onPress={() => toggle(id)}
            />
            <IconButton
              icon={copied === 'password' ? 'check' : 'copy'}
              label="Copy the password"
              onPress={async () => {
                await copySecret(password);
                setCopied('password');
              }}
            />
          </>
        }
      >
        <Secret text={shown ? password : null} />
      </Detail>
      <Text accessibilityLiveRegion="polite" className="px-0.5 text-sub text-muted">
        {copied === 'password'
          ? 'Copied. We’ll clear it when you come back to Nilayam.'
          : 'A copied password is cleared when you come back to Nilayam.'}
      </Text>
      {note !== '' && (
        <Detail label="Note">
          <Text className="text-title text-foreground">{note}</Text>
        </Detail>
      )}
      <Text className="px-0.5 text-sub text-muted">
        Password last changed on {formatDay(dayKey(new Date(changedAt)))}
      </Text>
    </TaskScreen>
  );
}

type DetailProps = { label: string; right?: ReactNode; children: ReactNode };
const Detail = ({ label, right, children }: DetailProps) => (
  <Tile className="min-h-[66px] flex-row items-center gap-2 rounded-2xl py-2.5 pl-3.5 pr-2.5">
    <View className="flex-1">
      <Text className="text-meta text-muted">{label}</Text>
      {children}
    </View>
    {right}
  </Tile>
);
