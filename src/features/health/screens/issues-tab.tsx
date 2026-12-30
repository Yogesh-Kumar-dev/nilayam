import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { avoidableLabels } from '@/features/meals/labels';
import { useQuery } from '@/shared/db/use-query';
import { Empty } from '@/shared/ui/empty';
import { Pill } from '@/shared/ui/pill';

import { GroupTitle, Row } from '../components/list';
import { getIssues, type Issue } from '../issues';
import { describeIssue, kindLabels } from '../labels';
import { getMedicines, isFinished } from '../medicines';

const add = () => router.push('/issue');

/** Health issues, split into long term, short term and past. */
export function IssuesTab({ today }: { today: string }) {
  const { issues, medicines } = useQuery((d) => ({
    issues: getIssues(d),
    medicines: getMedicines(d),
  }));

  if (issues.length === 0) {
    return (
      <Empty
        title="No health issues yet"
        text="Add conditions and allergies you live with, or something short like a fever. Your meals can leave out foods to avoid."
        action={{ label: 'Add a health issue', onPress: add }}
      />
    );
  }

  const groups: { label: string; items: Issue[]; past?: boolean }[] = [
    ...(['long', 'short'] as const).map((kind) => ({
      label: kindLabels[kind],
      items: issues.filter((i) => !i.endedOn && i.kind === kind),
    })),
    {
      label: 'Past',
      past: true,
      items: issues
        .filter((i) => i.endedOn)
        .sort((a, b) => (b.endedOn ?? '').localeCompare(a.endedOn ?? '')),
    },
  ];
  const countFor = (id: number) => {
    const n = medicines.filter((m) => m.issueId === id && !isFinished(m, today)).length;
    return n === 0 ? null : `${n} ${n === 1 ? 'medicine' : 'medicines'}`;
  };

  return (
    <ScrollView className="flex-1" contentContainerClassName="pb-6">
      {groups.map(({ label, items, past }) =>
        items.length === 0 ? null : (
          <View key={label}>
            <GroupTitle label={label} />
            {items.map((issue) => (
              <Row
                key={issue.id}
                title={issue.name}
                quiet={past}
                lines={[
                  describeIssue(issue, today),
                  !past && issue.avoids.length > 0
                    ? `Avoid ${issue.avoids.map((f) => avoidableLabels[f].toLowerCase()).join(', ')}`
                    : null,
                ]}
                side={countFor(issue.id)}
                onPress={() => router.push({ pathname: '/issue', params: { id: String(issue.id) } })}
              />
            ))}
          </View>
        ),
      )}
      <View className="p-4">
        <Pill label="Add a health issue" onPress={add} />
      </View>
    </ScrollView>
  );
}
