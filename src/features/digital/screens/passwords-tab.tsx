import { router } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { PaperStrip } from '@/features/papers/components/paper-strip';
import { getPapers } from '@/features/papers/papers';
import { getLastBackup } from '@/shared/backup/last';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { colors, rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Field } from '@/shared/ui/form';
import { IconButton } from '@/shared/ui/icon-button';
import { Text } from '@/shared/ui/text';
import { GroupTitle, LinkRow, Tile } from '@/shared/ui/tile';

import { Locked } from '../components/locked';
import { Secret, useReveal } from '../components/secret';
import { findLogins, getLogins, getPassword, KIND_ORDER, kindLabels, type LoginRow } from '../passwords';
import { lockVault, useVault } from '../vault';

const FEW = 6;
const OWN = { thingId: null, issueId: null };
const DOORS = [colors.lit, rooms.health.accent, rooms.household.accent, rooms.health.walls[1]];
const add = () => router.push('/edit-password');

export function PasswordsTab() {
  const open = useVault((s) => s.open);
  // Walking through another door locks it too.
  useEffect(() => lockVault, []);
  return open ? <Passwords /> : <Locked />;
}

function Passwords() {
  const logins = useQuery(getLogins);
  const papers = useQuery((d) => getPapers(d, OWN));
  const { at } = useQuery(getLastBackup);
  const today = useToday();
  const [search, setSearch] = useState('');
  const { shown, toggle } = useReveal();

  if (logins.length === 0 && papers.length === 0) {
    return (
      <>
        <Empty
          title="Nothing locked away yet"
          text="Keep passwords here, and papers of your own such as a passport, behind your fingerprint."
          action={{ label: 'Add a password', onPress: add }}
        />
        <View className="px-6">
          <Button label="Add a paper" onPress={() => router.push('/edit-paper')} />
        </View>
      </>
    );
  }

  const found = findLogins(logins, search);
  return (
    <>
      <PaperStrip papers={papers} owner={OWN} today={today} />
      {logins.length >= FEW && (
        <Field
          label="Find a password"
          value={search}
          onChange={setSearch}
          placeholder="App, website or user name"
          exact
        />
      )}
      {logins.length > 0 && found.length === 0 && (
        <Text className="py-4 text-center text-body text-muted">Nothing with that name.</Text>
      )}
      {KIND_ORDER.map((kind) => {
        const items = found.filter((l) => l.kind === kind);
        if (items.length === 0) return null;
        return (
          <Fragment key={kind}>
            <GroupTitle label={kindLabels[kind].many} />
            {items.map((login) => (
              <PasswordRow
                key={login.id}
                login={login}
                left={shown?.id === login.id ? shown.left : null}
                onToggle={() => toggle(login.id)}
              />
            ))}
          </Fragment>
        );
      })}
      <Button label="Add a password" main onPress={add} />
      <LinkRow
        label="Backup"
        detail={at ? formatDay(dayKey(new Date(at))) : 'Never saved'}
        onPress={() => router.push('/backup')}
      />
      <Text className="text-center text-sub text-muted">Locks again when you leave this room.</Text>
    </>
  );
}

type RowProps = { login: LoginRow; left: number | null; onToggle: () => void };

function PasswordRow({ login: { id, name, username }, left, onToggle }: RowProps) {
  const db = useDb();
  return (
    <Tile className="flex-row items-center gap-3 px-2.5 py-2.5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}${username ? `, ${username}` : ''}`}
        accessibilityHint="Opens it to copy or change"
        onPress={() => router.push({ pathname: '/password', params: { id: String(id) } })}
        className="flex-1 flex-row items-center gap-3 active:opacity-60"
      >
        <View
          aria-hidden
          className="h-[54px] w-[46px] items-center justify-center rounded-b-lg rounded-t-[23px]"
          style={{ backgroundColor: DOORS[id % DOORS.length] }}
        >
          <Text className="font-display text-heading text-foreground">
            {[...name][0].toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-title text-foreground">{name}</Text>
          {username !== '' && <Text className="text-sub text-muted">{username}</Text>}
          <Secret text={left === null ? null : getPassword(db, id)} />
        </View>
      </Pressable>
      {left === null ? (
        <IconButton icon="eye" label={`Show the ${name} password`} onPress={onToggle} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Hide the ${name} password`}
          onPress={onToggle}
          className="h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-foreground active:opacity-60"
        >
          <Text className="font-bold text-body text-background">{left}</Text>
        </Pressable>
      )}
    </Tile>
  );
}
