export type AlarmKind = 'chore' | 'check' | 'medicine' | 'water' | 'due';
export type AlarmAction =
  | 'start'
  | 'done'
  | 'taken'
  | 'drank'
  | 'skip'
  | 'snooze'
  | 'more5'
  | 'more10'
  | 'more20';

/** `quiet` is for quiet hours: it shows up, without a sound. */
export type RingMode = 'alarm' | 'once' | 'notify' | 'quiet';
export type AlarmButton = { action: AlarmAction; label: string };

type Look = {
  id: string;
  ring: RingMode;
  kind: AlarmKind;
  title: string;
  /** The character on the notification. */
  face: string;
  /** Paths of files to use in place of what is built in, so they can change without a build. */
  picture?: string;
  sound?: string;
  /** Off and on in turns, in milliseconds, to go with the sound. */
  pattern?: number[];
  vibrate: boolean;
  /** On the notification, which has room for three. */
  buttons: AlarmButton[];
};

/** What the phone needs to ring with Nilayam closed. */
export type Alarm = Look & {
  at: number;
  body: string;
  /** What to ask once started, and after how many minutes. */
  check?: Look & { minutes: number; name: string };
};
/** The parts a reminder doesn't have already. */
export type AlarmPlan = Omit<Alarm, 'id' | 'at' | 'title' | 'body'>;

/** Numbered in the order they were given. */
export type Answer = { n: number; id: string; action: AlarmAction; at: number };
export type Answers = { seen: number; answers: Answer[] };
