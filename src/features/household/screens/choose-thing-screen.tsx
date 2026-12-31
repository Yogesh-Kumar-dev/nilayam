import { router } from 'expo-router';
import { Fragment, useState } from 'react';

import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Tile } from '@/shared/ui/tile';

import { findKnown, kindLabels } from '../catalogue';
import { Alcove, Columns } from '../components/alcove';
import { Picture } from '../components/picture';
import { THING_KINDS } from '../constants';

/** Known things to pick from. Anything else can be typed. */
export function ChooseThingScreen() {
  const [typed, setTyped] = useState('');
  const name = typed.trim().replace(/^./, (letter) => letter.toUpperCase());
  const found = findKnown(name);
  const go = (params: { picture?: string; name?: string }) =>
    router.replace({ pathname: '/edit-thing', params });

  return (
    <TaskScreen room="household" title="Add a thing">
      <Field
        label="What is it?"
        value={typed}
        onChange={setTyped}
        placeholder="Type its name, or pick one below"
      />
      {name !== '' && (
        <Tile className="flex-row items-center gap-3 px-3.5 py-3">
          <Picture thing={{ picture: null, name }} width={56} />
          <Text className="flex-1 font-semibold text-title text-foreground">{name}</Text>
          <Button
            label="Add"
            accessibilityLabel={`Add ${name}`}
            size="small"
            main
            onPress={() => go({ name })}
          />
        </Tile>
      )}
      {THING_KINDS.map((kind) => {
        const items = found.filter((k) => k.kind === kind);
        if (items.length === 0) return null;
        return (
          <Fragment key={kind}>
            <GroupTitle label={kindLabels[kind].many} />
            <Columns count={3}>
              {items.map((known) => (
                <Alcove
                  key={known.key}
                  thing={{ picture: known.key, name: known.name }}
                  small
                  onPress={() => go({ picture: known.key })}
                />
              ))}
            </Columns>
          </Fragment>
        );
      })}
    </TaskScreen>
  );
}
