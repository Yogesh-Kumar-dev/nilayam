import { Face } from '@/features/household/components/face';

import type { Eater } from '../table';

/** Someone at the table: their photo, or the first letter of their name. */
export const EaterFace = ({ eater, size }: { eater: Eater; size?: number }) => (
  <Face
    contact={{
      group: 'people',
      role: '',
      name: eater.person?.name ?? eater.name,
      photo: eater.person?.photo ?? null,
    }}
    size={size}
  />
);
