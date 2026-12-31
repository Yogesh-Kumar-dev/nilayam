import { useState } from 'react';

import { useDb } from '@/shared/db/provider';
import { Field, FormScreen } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { callFamily, getFamilyName, setFamilyName } from '../family-name';

export function FamilyNameForm() {
  const db = useDb();
  const [name, setName] = useState(() => getFamilyName(db));
  return (
    <FormScreen
      room="people"
      title="Family name"
      saveLabel="Save"
      missing={null}
      onSave={() => {
        setFamilyName(db, name);
        goBack();
      }}
    >
      <Field
        label="Family name"
        value={name}
        onChange={setName}
        placeholder="The surname, or a name for your home"
        maxLength={30}
      />
      <Text className="px-1 text-sub text-muted">
        {name.trim()
          ? `The house will say “${callFamily(name.trim())}”.`
          : 'It goes on the front of the family house. Leave it empty if you’d rather not.'}
      </Text>
    </FormScreen>
  );
}
