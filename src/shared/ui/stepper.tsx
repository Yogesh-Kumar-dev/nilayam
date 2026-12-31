import { Button } from './button';
import { Lines, Tile } from './tile';

type Props = {
  title: string;
  /** For screen readers, such as "One month less". */
  less: string;
  more: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

/** A number to nudge up or down. */
export const Stepper = ({ title, less, more, value, min, max, onChange }: Props) => (
  <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
    <Lines title={title} />
    <Button
      label="−"
      accessibilityLabel={less}
      size="small"
      disabled={value <= min}
      onPress={() => onChange(value - 1)}
    />
    <Button
      label="+"
      accessibilityLabel={more}
      size="small"
      disabled={value >= max}
      onPress={() => onChange(value + 1)}
    />
  </Tile>
);
