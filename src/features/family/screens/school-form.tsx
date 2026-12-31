import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { Field, FormScreen } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';

import { HelperPicker } from '../components/helper-picker';
import { getHelpers, getSchool, saveDetails, setHelpers } from '../details';
import { getPerson } from '../people';

export function SchoolForm({ id = 0 }: { id?: number }) {
  const db = useDb();
  const [person] = useState(() => getPerson(db, id));
  const [saved] = useState(() => getSchool(db, id));
  const [school, setSchool] = useState(saved.school);
  const [className, setClass] = useState(saved.className);
  const [house, setHouse] = useState(saved.house);
  const [teachers, setTeachers] = useState(() => getHelpers(db, id, 'teacher').map((t) => t.id));
  if (!person) return <Redirect href="/family" />;
  return (
    <FormScreen
      room="people"
      title="School"
      saveLabel="Save"
      missing={null}
      onSave={() => {
        saveDetails(db, id, { school, className, house });
        setHelpers(db, id, 'teacher', teachers);
        goBack();
      }}
    >
      <Field
        label="School or college"
        value={school}
        onChange={setSchool}
        placeholder="If you want"
      />
      <View className="flex-row gap-2">
        <Field
          className="flex-1"
          label="Class"
          value={className}
          onChange={setClass}
          placeholder="Such as 4 B"
        />
        <Field
          className="flex-1"
          label="House"
          value={house}
          onChange={setHouse}
          placeholder="Such as Red"
        />
      </View>
      <HelperPicker
        label="Who teaches them?"
        value={teachers}
        onChange={setTeachers}
        fits={(c) =>
          c.group === 'people' ||
          /teach|school|tuition|coach|sir|miss|madam/i.test(`${c.role} ${c.name}`)
        }
      />
    </FormScreen>
  );
}
