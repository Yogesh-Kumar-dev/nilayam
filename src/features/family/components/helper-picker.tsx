import { router } from 'expo-router';

import { getContacts, type Contact } from '@/features/household/contacts';
import { useQuery } from '@/shared/db/use-query';
import { Chip } from '@/shared/ui/chip';
import { Section, Wrap } from '@/shared/ui/form';

type Props = {
  label: string;
  value: readonly number[];
  onChange: (ids: number[]) => void;
  /** Which contacts are likely ones. */
  fits: (c: Contact) => boolean;
};

/** A doctor or a teacher, from the contacts. */
export function HelperPicker({ label, value, onChange, fits }: Props) {
  const contacts = useQuery((d) =>
    getContacts(d).filter((c) => c.family === null && (fits(c) || value.includes(c.id))),
  );
  return (
    <Section
      label={label}
      hint={contacts.length === 0 ? 'Add them to People first, and they’ll be here.' : undefined}
    >
      <Wrap>
        {contacts.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            on={value.includes(c.id)}
            role="checkbox"
            onPress={() =>
              onChange(value.includes(c.id) ? value.filter((x) => x !== c.id) : [...value, c.id])
            }
          />
        ))}
        <Chip
          label="Add a contact"
          on={false}
          role="checkbox"
          onPress={() => router.push('/edit-contact')}
        />
      </Wrap>
    </Section>
  );
}
