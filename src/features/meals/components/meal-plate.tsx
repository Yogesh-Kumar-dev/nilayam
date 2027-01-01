import { dishesOf, type Meal } from '../plan/fill';
import { Plate } from './plate';

type Props = {
  meal: Meal;
  size: number;
  /** Gets bigger with each dish, up to this size. */
  upTo?: number;
};

/** The plate for a planned meal: its base, then every dish, then the extras. */
export function MealPlate({ meal, size, upTo = size }: Props) {
  const { dishIds, mainId, extraIds, more = [] } = meal;
  if (more.length === 0) {
    return (
      <Plate dishIds={dishIds} pairingIds={mainId ? [mainId, ...extraIds] : extraIds} size={size} />
    );
  }
  const added = dishesOf(meal).length - 1;
  return (
    <Plate
      dishIds={dishIds}
      dishes={mainId ? [{ kind: 'curry', id: mainId }, ...more] : more}
      pairingIds={extraIds}
      size={Math.min(upTo, Math.round(size * (1 + 0.16 * added)))}
    />
  );
}
