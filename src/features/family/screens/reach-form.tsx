import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  getContact,
  readPlace,
  savePhones,
  writePlace,
  type Phone,
} from '@/features/household/contacts';
import { contacts } from '@/features/household/schema';
import { useDb } from '@/shared/db/provider';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { ToggleRow } from '@/shared/ui/toggle';
import { eq } from 'drizzle-orm';

import { SITES, type Site } from '../constants';
import { wordsFor } from '../people';
import { getSocials, linkOf, saveSocials, sites, type Social } from '../socials';

const FIRST: Site[] = ['instagram', 'facebook'];
const NEW_PHONE: Phone = { label: 'Mobile', number: '' };

/** Numbers, chats and pages, for anyone in People. */
export function ReachForm({ id = 0 }: { id?: number }) {
  const db = useDb();
  const [contact] = useState(() => getContact(db, id));
  const [phones, setPhones] = useState<Phone[]>(
    contact?.phones.length ? contact.phones : [NEW_PHONE],
  );
  const [socials, setSocials] = useState<Social[]>(() => {
    const saved = getSocials(db, id);
    return [
      ...saved,
      ...FIRST.filter((s) => !saved.some((x) => x.site === s)).map((site) => ({
        site,
        handle: '',
      })),
    ];
  });
  const [place, setPlace] = useState(contact ? writePlace(contact) : '');
  if (!contact) return <Redirect href={{ pathname: '/household', params: { tab: 'people' } }} />;

  const changePhone = (i: number, next: Partial<Phone>) =>
    setPhones(phones.map((p, j) => (i === j ? { ...p, ...next } : p)));
  const changeSocial = (i: number, handle: string) =>
    setSocials(socials.map((s, j) => (i === j ? { ...s, handle } : s)));
  const wrong = socials.find((s) => s.handle.trim() && !linkOf(s));
  const { them } = wordsFor(contact.gender);
  const save = () => {
    savePhones(db, id, phones);
    saveSocials(db, id, socials);
    if (contact.family) db.update(contacts).set(readPlace(place)).where(eq(contacts.id, id)).run();
    goBack();
  };
  return (
    <FormScreen
      room="people"
      title={`Find ${them}`}
      saveLabel="Save"
      missing={
        wrong ? `Paste the link for ${sites[wrong.site].label}, or a name without spaces.` : null
      }
      onSave={save}
    >
      {phones.map((p, i) => (
        <View key={i} className="gap-2">
          <View className="flex-row gap-2">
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
              placeholder="If you have it"
              maxLength={30}
              phone
            />
          </View>
          {p.number.trim() !== '' && (
            <ToggleRow
              label="This number is on WhatsApp"
              detail="Adds a button that opens your chat"
              value={p.whatsapp ?? false}
              onChange={(whatsapp) => changePhone(i, { whatsapp })}
            />
          )}
        </View>
      ))}
      {phones.every((p) => p.number.trim()) && (
        <View className="flex-row">
          <Button
            label="Another number"
            size="small"
            onPress={() => setPhones([...phones, NEW_PHONE])}
          />
        </View>
      )}
      {socials.map((s, i) => (
        <Field
          key={i}
          label={sites[s.site].label}
          value={s.handle}
          onChange={(text) => changeSocial(i, text)}
          placeholder={sites[s.site].hint}
          maxLength={300}
          exact
        />
      ))}
      <Section label="Add another">
        <Wrap>
          {SITES.filter((s) => s === 'other' || !socials.some((x) => x.site === s)).map((site) => (
            <Chip
              key={site}
              label={sites[site].label}
              on={false}
              role="checkbox"
              onPress={() => setSocials([...socials, { site, handle: '' }])}
            />
          ))}
        </Wrap>
      </Section>
      {contact.family && (
        <Field
          label="Address or map link"
          value={place}
          onChange={setPlace}
          placeholder="Type it, or paste what Maps shares"
          multiline
        />
      )}
      <Text className="px-1 text-sub text-muted">
        Type the name or paste a link, whichever is easier. Nilayam only opens the page. It never
        signs in or reads anything from it.
      </Text>
    </FormScreen>
  );
}
