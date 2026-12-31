import { useState } from 'react';

import { uniqueWords } from '@/shared/lib/words';

import { Button } from './button';
import { Chip } from './chip';
import { Field, Wrap } from './form';

/**
 * A short list someone types, one at a time. What is typed but not added yet counts too,
 * so nobody loses it by saving first: `all` has it.
 */
export function useTypedList(saved: readonly string[]) {
  const [items, setItems] = useState<readonly string[]>(saved);
  const [typing, setTyping] = useState('');
  const all = uniqueWords([...items, typing]);
  return { items, setItems, typing, setTyping, all };
}

type Props = {
  list: ReturnType<typeof useTypedList>;
  label: string;
  placeholder: string;
};

export function TypedList({ list, label, placeholder }: Props) {
  const { items, setItems, typing, setTyping, all } = list;
  return (
    <>
      {items.length > 0 && (
        <Wrap>
          {items.map((item) => (
            <Chip
              key={item}
              label={item}
              on
              role="checkbox"
              onPress={() => setItems(items.filter((i) => i !== item))}
            />
          ))}
        </Wrap>
      )}
      <Field
        label={label}
        value={typing}
        onChange={setTyping}
        placeholder={placeholder}
        maxLength={40}
        right={
          <Button
            label="Add"
            size="small"
            disabled={!typing.trim()}
            onPress={() => {
              setItems(all);
              setTyping('');
            }}
          />
        }
      />
    </>
  );
}
