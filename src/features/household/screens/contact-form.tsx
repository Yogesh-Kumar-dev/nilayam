import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { getIssues } from '@/features/health/issues';
import { canPick, pickNumber } from '@/shared/contacts/device';
import { useDb } from '@/shared/db/provider';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Choices, DeleteButton, Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { LinkRow } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { CONTACT_GROUPS, groupLabels, type ContactGroup } from '../constants';
import {
  deleteContact,
  findByNumber,
  getContact,
  getContacts,
  getLinks,
  readPlace,
  sameNumber,
  saveContact,
  writePlace,
  type Phone,
} from '../contacts';
import { guessGroup, guessRole, rolesIn } from '../roles';
import { getThings } from '../things';

const groups = CONTACT_GROUPS.map((value) => ({ value, label: groupLabels[value] }));
const FAMILY = ['Friend', 'Neighbour', 'Relative'];
const NEW_PHONE: Phone = { label: 'Mobile', number: '' };

type Props = { id?: number; thing?: number; /** What a new one starts as. */ startAs?: ContactGroup };

export function ContactForm({ id, thing, startAs = 'help' }: Props) {
  const db = useDb();
  const [saved] = useState(() => (id === undefined ? undefined : getContact(db, id)));
  const [others] = useState(() => getContacts(db).filter((c) => c.id !== id));
  const [things] = useState(() => getThings(db));
  const [issues] = useState(() => getIssues(db).filter((i) => !i.endedOn));
  const [group, setGroup] = useState<ContactGroup>(saved?.group ?? startAs);
  const [name, setName] = useState(saved?.name ?? '');
  const [role, setRole] = useState(saved?.role ?? '');
  const [phones, setPhones] = useState<Phone[]>(saved?.phones.length ? saved.phones : [NEW_PHONE]);
  const [place, setPlace] = useState(saved ? writePlace(saved) : '');
  const [note, setNote] = useState(saved?.note ?? '');
  const [links] = useState(() => (id === undefined ? undefined : getLinks(db, id)));
  const [thingIds, setThings] = useState<number[]>(
    links?.things.map((t) => t.id) ?? (thing === undefined ? [] : [thing]),
  );
  const [issueIds, setIssues] = useState<number[]>(links?.issues.map((i) => i.id) ?? []);
  const [failed, setFailed] = useState(false);
  if (id !== undefined && !saved) {
    return <Redirect href={{ pathname: '/household', params: { tab: 'people' } }} />;
  }

  const twin = phones.map((p) => findByNumber(others, p.number)).find((c) => c !== undefined);
  const flip = (list: number[], item: number) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
  const changePhone = (i: number, next: Partial<Phone>) =>
    setPhones(phones.map((p, j) => (i === j ? { ...p, ...next } : p)));

  const pick = async () => {
    Keyboard.dismiss();
    try {
      setFailed(false);
      const picked = await pickNumber();
      if (!picked) return;
      const phone = { label: picked.kind || 'Mobile', number: picked.number };
      setPhones((now) => {
        const filled = now.filter((p) => p.number.trim());
        return filled.some((p) => sameNumber(p.number, phone.number)) ? filled : [...filled, phone];
      });
      // Only what is still empty, so picking a second number changes nothing else.
      if (name.trim()) return;
      setName(picked.name);
      if (!role) setRole(guessRole(picked.name));
      setGroup(guessGroup(picked.name) ?? group);
    } catch {
      setFailed(true);
    }
  };

  const save = () => {
    const contactId = saveContact(
      db,
      {
        group,
        name,
        role,
        phones,
        ...readPlace(place),
        note,
        thingIds,
        issueIds: group === 'health' ? issueIds : [],
      },
      id,
    );
    if (id === undefined && thing === undefined) {
      router.replace({ pathname: '/contact', params: { id: String(contactId) } });
    } else goBack();
  };

  const suggested = group === 'people' ? FAMILY : rolesIn(group).map((r) => r.label);
  return (
    <FormScreen
      room="people"
      title={id !== undefined ? 'Change contact' : startAs === 'places' ? 'Add a place' : 'Add a contact'}
      saveLabel="Save contact"
      missing={name.trim() ? null : 'Give them a name.'}
      onSave={save}
    >
      {canPick && (
        <View className="gap-1.5">
          <Button
            label={
              phones.some((p) => p.number.trim())
                ? 'Pick another number'
                : 'Pick from your phone’s contacts'
            }
            onPress={pick}
          />
          <Text className={`px-1 text-sub ${failed ? 'font-semibold text-alert' : 'text-muted'}`}>
            {failed
              ? 'Your phone’s contacts didn’t open. You can type it in below.'
              : 'Nilayam gets only the one you tap, never your whole list.'}
          </Text>
        </View>
      )}
      <Choices
        label="Who or what is it?"
        options={groups}
        value={group}
        onChange={setGroup}
        wide
        compact
      />
      <Field label="Name" value={name} onChange={setName} placeholder="What you call them" />
      <Field
        label={group === 'people' ? 'Who are they?' : group === 'places' ? 'What is it?' : 'What do they do?'}
        value={role}
        onChange={setRole}
        placeholder="If you want"
      />
      <Wrap>
        {suggested.map((label) => (
          <Chip
            key={label}
            label={label}
            on={role === label}
            role="radio"
            onPress={() => setRole(role === label ? '' : label)}
          />
        ))}
      </Wrap>

      {phones.map((p, i) => (
        <View key={i} className="flex-row gap-2">
          <Field
            className="w-[34%]"
            label="Which"
            value={p.label}
            onChange={(label) => changePhone(i, { label })}
            placeholder="Mobile"
          />
          <Field
            className="flex-1"
            label="Phone"
            value={p.number}
            onChange={(number) => changePhone(i, { number })}
            placeholder="If they have one"
            maxLength={30}
            phone
          />
        </View>
      ))}
      {phones[0]?.number.trim() !== '' && (
        <ToggleRow
          label="This number is on WhatsApp"
          detail="Adds a button that opens your chat"
          value={phones[0]?.whatsapp ?? false}
          onChange={(whatsapp) => changePhone(0, { whatsapp })}
        />
      )}
      {twin && (
        <Text className="px-1 text-sub text-foreground">
          {twin.name} already has this number here.
        </Text>
      )}
      {phones.every((p) => p.number.trim()) && (
        <View className="flex-row">
          <Button
            label="Type another number"
            size="small"
            onPress={() => setPhones([...phones, NEW_PHONE])}
          />
        </View>
      )}

      <Field
        label="Address or map link"
        value={place}
        onChange={setPlace}
        placeholder="Type it, or paste what Maps shares"
        multiline
      />
      <Field
        label={group === 'places' ? 'How to find it' : 'Note'}
        value={note}
        onChange={setNote}
        placeholder={group === 'places' ? 'Such as blue gate, opposite the park' : 'Such as evenings after 5'}
        multiline
      />

      {things.length > 0 && (
        <Section label={group === 'places' ? 'Which things is it for?' : 'What do they look after?'}>
          <Wrap>
            {things.map((t) => (
              <Chip
                key={t.id}
                label={t.name}
                on={thingIds.includes(t.id)}
                role="checkbox"
                onPress={() => setThings(flip(thingIds, t.id))}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {group === 'people' && id === undefined && (
        <LinkRow
          label="Are they family?"
          detail="Add them to the house"
          onPress={() => router.replace('/edit-person')}
        />
      )}
      {group === 'health' && issues.length > 0 && (
        <Section label="Which health issues?">
          <Wrap>
            {issues.map((i) => (
              <Chip
                key={i.id}
                label={i.name}
                on={issueIds.includes(i.id)}
                role="checkbox"
                onPress={() => setIssues(flip(issueIds, i.id))}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this contact"
            onDelete={() => {
              deleteContact(db, id);
              router.dismissTo({ pathname: '/household', params: { tab: 'people' } });
            }}
          />
        </View>
      )}
    </FormScreen>
  );
}
