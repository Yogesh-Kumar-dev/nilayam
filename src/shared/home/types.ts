export type Shortcut = {
  id: string;
  label: string;
  url: string;
  /** A drawing on a 24 by 24 grid, such as those in `icon.tsx`. */
  icon: string;
  back: string;
  color: string;
};

type Line = { text: string; bold?: boolean; size?: number; color?: string };
/** What the widget shows from a time on, until the next one starts. */
export type WidgetView = {
  from: number;
  url: string;
  back: string;
  /** Three at most. */
  lines: Line[];
  /** A picture in a file, by its path. */
  picture?: string;
  /** Something to count, with a button. Each tap shows the next of `counts`. */
  foot?: Omit<Line, 'text'> & { counts: string[]; button: string; id: string; answer: string };
};
