/**
 * The only place colours are defined. Tailwind classes (`bg-background`) read
 * `colors`. Each module is a room with its own `accent` and `tint`, reached
 * through `useRoom`, so shared parts take on the colour of the room they are in.
 */
const colors = {
  background: '#FFFFFF',
  foreground: '#1F1A2B',
  muted: '#5B5468',
  faint: '#C9C4D3',
  off: '#8A8396',
  alert: '#9A2A12',
  /** Behind a warning to read first. */
  caution: '#FCEBC3',
  /** Money that went over, always beside words that say so. */
  over: '#F0958E',
  /** A window with its light on. */
  lit: '#F6BE4B',
  /** Light from an open door. */
  lamplight: '#FFEDBD',
  /** The outline of an unlit window on a coloured wall. */
  dim: 'rgba(31,26,43,0.4)',
  /** Under someone standing on the floor. */
  shadow: 'rgba(31,26,43,0.16)',
  /** Quiet buttons on a coloured wall. */
  glass: 'rgba(255,255,255,0.62)',
  /** Behind a sheet. */
  scrim: 'rgba(31,26,43,0.55)',
};

/** `walls` and `shades` go in the order of the room's own tabs. */
const rooms = {
  hall: { accent: '#DAD4E6', tint: '#F3F0F8', walls: ['#DAD4E6'], shades: ['#BFB6D1'] },
  meals: {
    accent: '#F6BE4B',
    tint: '#FDF1D2',
    walls: ['#F6BE4B', '#F3A95C', '#FAD98A'],
    shades: ['#E3A732', '#DE9143', '#E8C166'],
  },
  health: {
    accent: '#9CC5EC',
    tint: '#E4F0FB',
    walls: ['#9CC5EC', '#A5D8CE', '#C3CEF7'],
    shades: ['#82AFDB', '#88C2B7', '#A7B5E6'],
  },
  household: {
    accent: '#F5A6A0',
    tint: '#FDE6E3',
    walls: ['#F5A6A0', '#F4C0CE', '#F8C98B', '#E3B4D6'],
    shades: ['#E38C86', '#DD9CAF', '#E0A35C', '#C896BA'],
  },
  /** A room inside Household, with lamplight of its own. */
  devotion: { accent: '#F8C98B', tint: '#FEF1DF', walls: ['#F8C98B'], shades: ['#E0A35C'] },
  /** Also in Household, for people and family. */
  people: { accent: '#E3B4D6', tint: '#F8ECF4', walls: ['#E3B4D6'], shades: ['#C896BA'] },
  digital: {
    accent: '#BCAEF0',
    tint: '#EDE8FC',
    walls: ['#BCAEF0', '#DDBAEF', '#AFC0F5'],
    shades: ['#A393DF', '#C7A0DD', '#93A6E2'],
  },
  money: {
    accent: '#9BD0A0',
    tint: '#E5F4E6',
    walls: ['#9BD0A0', '#C3DB8F', '#93D0C4'],
    shades: ['#7FBA86', '#A8C473', '#76B8AB'],
  },
};

module.exports = { colors, rooms };
