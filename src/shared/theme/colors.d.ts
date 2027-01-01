export declare const colors: {
  readonly background: string;
  readonly foreground: string;
  readonly muted: string;
  readonly faint: string;
  readonly off: string;
  readonly alert: string;
  readonly over: string;
  readonly lit: string;
  readonly lamplight: string;
  readonly dim: string;
  readonly caution: string;
  readonly shadow: string;
  readonly glass: string;
  readonly scrim: string;
};

export type RoomColors = {
  readonly accent: string;
  readonly tint: string;
  readonly walls: readonly string[];
  readonly shades: readonly string[];
};

export type RoomName = 'hall' | 'meals' | 'health' | 'household' | 'digital' | 'money' | 'devotion' | 'people';

export declare const rooms: Readonly<Record<RoomName, RoomColors>>;
