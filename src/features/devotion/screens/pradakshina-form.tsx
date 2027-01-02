import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useToday } from '@/shared/lib/use-today';
import { Chip } from '@/shared/ui/chip';
import { DeleteButton, Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { LinkRow } from '@/shared/ui/tile';

import {
  deletePradakshina,
  findTwin,
  getPradakshina,
  getPradakshinas,
  getTemples,
  savePradakshina,
} from '../pradakshinas';

const HOME = { pathname: '/household', params: { tab: 'devotion' } } as const;

export function PradakshinaForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getPradakshina(db, id, today)));
  const [all] = useState(() => getPradakshinas(db, today));
  const [temples] = useState(() => getTemples(db));
  const [god, setGod] = useState(saved?.god ?? '');
  // Null is a new one, typed below.
  const [templeId, setTemple] = useState<number | null>(saved?.templeId ?? null);
  const [name, setName] = useState('');
  if (id !== undefined && !saved) return <Redirect href={HOME} />;

  // One that isn't called a temple in the address book any more is still offered.
  const offered = temples.map((t) => ({ id: t.id, name: t.name }));
  if (saved?.templeId && saved.temple && !offered.some((t) => t.id === saved.templeId)) {
    offered.unshift({ id: saved.templeId, name: saved.temple });
  }
  const chosen = offered.find((t) => t.id === templeId);
  const twin = findTwin(all, god, chosen?.name ?? name, id);
  const missing = !god.trim()
    ? 'Say which god.'
    : !chosen && !name.trim()
      ? 'Say which temple.'
      : twin
        ? 'You are already counting these.'
        : null;

  return (
    <FormScreen
      room="devotion"
      title={id === undefined ? 'Count pradakshinas' : 'Change it'}
      saveLabel="Save"
      missing={missing}
      onSave={() => {
        savePradakshina(db, { god, temple: chosen ? { id: chosen.id } : { name } }, id);
        goBack();
      }}
    >
      <Field
        label="Which god?"
        value={god}
        onChange={setGod}
        placeholder="Such as Anjaneya Swamy"
      />
      {offered.length > 0 && (
        <Section label="Which temple?">
          <Wrap>
            {offered.map((t) => (
              <Chip
                key={t.id}
                label={t.name}
                on={t.id === templeId}
                role="radio"
                onPress={() => setTemple(t.id)}
              />
            ))}
            <Chip
              label="Another temple"
              on={!chosen}
              role="radio"
              onPress={() => setTemple(null)}
            />
          </Wrap>
        </Section>
      )}
      {!chosen && (
        <Field
          label={offered.length > 0 ? 'What is it called?' : 'Which temple?'}
          value={name}
          onChange={setName}
          placeholder="Such as the temple by the lake"
        />
      )}
      {!chosen && (
        <Text className="px-1 text-sub text-muted">
          It’s saved with your places in People, where you can add its address.
        </Text>
      )}
      {id !== undefined && chosen && (
        <LinkRow
          label={`Address of ${chosen.name}`}
          onPress={() =>
            router.push({ pathname: '/contact', params: { id: String(chosen.id) } })
          }
        />
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this and its count"
            onDelete={() => {
              // Past the counting screen, which has nothing to show now.
              router.dismissTo(HOME);
              deletePradakshina(db, id);
            }}
          />
        </View>
      )}
    </FormScreen>
  );
}
