import { router } from 'expo-router';
import { Fragment } from 'react';

import { useQuery } from '@/shared/db/use-query';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { GroupTitle, Row } from '@/shared/ui/tile';

import { describeCourse, describeMedicine } from '../labels';
import { getMedicines, isFinished } from '../medicines';

const add = () => router.push('/medicine');

export function MedicinesTab({ today }: { today: string }) {
  const medicines = useQuery(getMedicines);

  if (medicines.length === 0) {
    return (
      <Empty
        title="No medicines yet"
        text="Add the dose and times from your prescription."
        action={{ label: 'Add a medicine', onPress: add }}
      />
    );
  }

  const current = medicines.filter((m) => !isFinished(m, today));
  const groups = [
    { label: 'Ongoing', items: current.filter((m) => m.endsOn === null) },
    { label: 'For a few days', items: current.filter((m) => m.endsOn !== null) },
    { label: 'Finished', items: medicines.filter((m) => isFinished(m, today)), past: true },
  ];

  return (
    <>
      {groups.map(({ label, items, past }) =>
        items.length === 0 ? null : (
          <Fragment key={label}>
            <GroupTitle label={label} />
            {items.map((m) => (
              <Row
                key={m.id}
                title={m.name}
                quiet={past}
                lines={[describeMedicine(m), m.issueName && `For ${m.issueName}`]}
                side={describeCourse(m, today)}
                onPress={() => router.push({ pathname: '/medicine', params: { id: String(m.id) } })}
              />
            ))}
          </Fragment>
        ),
      )}
      <Button label="Add a medicine" main onPress={add} />
    </>
  );
}
