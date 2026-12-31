import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet, setDiet } from '@/shared/profile/diet';
import { Choices, Section } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';

import { DIETS } from '../constants';
import { dietLabels } from '../labels';
import { getNamesFirst, setNamesFirst, type NamesFirst } from '../names';

const options = DIETS.map((value) => ({ value, label: dietLabels[value] }));
const nameOptions: { value: NamesFirst; label: string }[] = [
  { value: 'te', label: 'తెలుగు first' },
  { value: 'en', label: 'English first' },
];

/** What you eat, and how dishes are named. Only Meals uses these. */
export function MealChoicesScreen() {
  const db = useDb();
  const diet = useQuery(getDiet);
  const namesFirst = useQuery(getNamesFirst);
  return (
    <TaskScreen room="meals" title="Food and names">
      <Section label="I eat" hint="Meals only shows dishes that fit.">
        <Choices label="I eat" options={options} value={diet} onChange={(d) => setDiet(db, d)} />
      </Section>
      <Section
        label="Dish names"
        hint="Both are always shown. This one comes first, and is bigger."
      >
        <Choices
          label="Dish names"
          options={nameOptions}
          value={namesFirst}
          onChange={(first) => setNamesFirst(db, first)}
        />
      </Section>
    </TaskScreen>
  );
}
