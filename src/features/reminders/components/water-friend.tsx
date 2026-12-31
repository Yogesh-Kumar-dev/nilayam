import { useQuery } from '@/shared/db/use-query';
import { DeityFigure } from '@/shared/ui/characters/deity';
import { glassMoment } from '@/shared/ui/characters/deity-types';
import { useMoment } from '@/shared/ui/characters/use-moment';

import { getReminderSettings } from '../settings';

type Props = {
  width: number;
  /** How many there are after the one just drunk, or null when none was. */
  drank: number | null;
  goal: number;
};

/** Sits beside the count, and is glad about each glass. */
export function WaterFriend({ width, drank, goal }: Props) {
  const { deity } = useQuery(getReminderSettings);
  const moment = useMoment(drank === null ? 'idle' : glassMoment(drank, goal));
  return <DeityFigure name={deity} width={width} item="glass" moment={moment} calm />;
}
