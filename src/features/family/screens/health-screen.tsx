import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Locked } from '@/features/digital/components/locked';
import { useVault, withoutLocking } from '@/features/digital/vault';
import { ContactRow } from '@/features/household/components/contact-row';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { send } from '@/shared/lib/open';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { CopyTile } from '@/shared/ui/copy-tile';
import { Empty } from '@/shared/ui/empty';
import { Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Tile } from '@/shared/ui/tile';

import { HelperPicker } from '../components/helper-picker';
import { getHealth, getHelpers, saveDetails, setHelpers, toHealthMessage } from '../details';
import { getPerson } from '../people';

const BLOOD = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'];

/** Nothing in here is read until the phone's owner unlocks it. */
function Guard({ id, children }: { id: number; children: (name: string) => React.ReactNode }) {
  const open = useVault((s) => s.open);
  const person = useQuery((d) => getPerson(d, id));
  if (!person) return <Redirect href="/family" />;
  if (!open) {
    return (
      <TaskScreen room="digital" title="Locked">
        <Locked />
      </TaskScreen>
    );
  }
  return children(person.family === 'you' ? 'You' : person.name);
}

export const HealthScreen = ({ id = 0 }: { id?: number }) => (
  <Guard id={id}>{(name) => <Health id={id} name={name} />}</Guard>
);
export const HealthForm = ({ id = 0 }: { id?: number }) => (
  <Guard id={id}>{() => <Form id={id} />}</Guard>
);

function Health({ id, name }: { id: number; name: string }) {
  const { health, doctors } = useQuery((d) => ({
    health: getHealth(d, id),
    doctors: getHelpers(d, id, 'doctor'),
  }));
  const [sending, setSending] = useState(false);
  const { allergies, reaction, blood, hospital } = health;
  const change = () => router.push({ pathname: '/edit-person-health', params: { id: String(id) } });
  if (!allergies && !blood && !hospital && doctors.length === 0) {
    return (
      <TaskScreen room="digital" title={`${name}, locked`}>
        <Empty
          title="For when it matters"
          text="Keep allergies, the blood group and the doctor here, apart from everything else."
          action={{ label: 'Add them', onPress: change }}
        />
      </TaskScreen>
    );
  }
  const message = toHealthMessage(name, health, doctors);
  return (
    <TaskScreen
      room="digital"
      title={`${name}, locked`}
      action={{ label: 'Change', onPress: change }}
    >
      {allergies !== '' && (
        <Tile color={colors.caution} className="px-4 py-3.5">
          <Text className="text-sub text-muted">Allergies</Text>
          <Text className="font-semibold text-[20px] leading-7 text-foreground">{allergies}</Text>
          {reaction !== '' && <Text className="text-body text-foreground">{reaction}</Text>}
        </Tile>
      )}
      {blood !== '' && <CopyTile label="Blood group" value={blood} />}
      {hospital !== '' && <CopyTile label="Goes to" value={hospital} />}
      {doctors.length > 0 && <GroupTitle label="Doctor" />}
      {doctors.map((d) => (
        <ContactRow key={d.id} contact={d} />
      ))}
      {sending ? (
        <Tile className="gap-3 p-4">
          <Text className="text-sub text-muted">What they’ll get</Text>
          <Text className="text-body text-foreground">{message}</Text>
          <Button
            label="Send it"
            main
            onPress={() => void withoutLocking(async () => void (await send(message)))}
          />
        </Tile>
      ) : (
        <Button label="Send this to someone" onPress={() => setSending(true)} />
      )}
      <Text className="px-1 text-sub text-muted">
        For a school form or a babysitter. It locks again when you leave.
      </Text>
    </TaskScreen>
  );
}

function Form({ id }: { id: number }) {
  const db = useDb();
  const [saved] = useState(() => getHealth(db, id));
  const [allergies, setAllergies] = useState(saved.allergies);
  const [reaction, setReaction] = useState(saved.reaction);
  const [blood, setBlood] = useState(saved.blood);
  const [hospital, setHospital] = useState(saved.hospital);
  const [doctors, setDoctors] = useState(() => getHelpers(db, id, 'doctor').map((d) => d.id));
  return (
    <FormScreen
      room="digital"
      title="Behind the lock"
      saveLabel="Save"
      missing={null}
      onSave={() => {
        saveDetails(db, id, { allergies, reaction, blood, hospital });
        setHelpers(db, id, 'doctor', doctors);
        goBack();
      }}
    >
      <Field
        label="Allergies"
        value={allergies}
        onChange={setAllergies}
        placeholder="Such as peanuts"
        maxLength={200}
      />
      <Field
        label="What happens, and what the doctor said to do"
        value={reaction}
        onChange={setReaction}
        placeholder="If you want"
        multiline
      />
      <Section label="Blood group">
        <Wrap>
          {BLOOD.map((b) => (
            <Chip
              key={b}
              label={b}
              on={blood === b}
              role="radio"
              onPress={() => setBlood(blood === b ? '' : b)}
            />
          ))}
        </Wrap>
      </Section>
      <Field
        label="Hospital or clinic, with a file number"
        value={hospital}
        onChange={setHospital}
        placeholder="If you want"
        maxLength={120}
      />
      <HelperPicker
        label="Doctor"
        value={doctors}
        onChange={setDoctors}
        fits={(c) => c.group === 'health'}
      />
      <View className="h-1" />
    </FormScreen>
  );
}
