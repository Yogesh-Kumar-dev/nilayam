import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const paths = {
  back: 'M15 18l-6-6 6-6',
  forward: 'M9 6l6 6-6 6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  down: 'm6 9 6 6 6-6',
  rupee: 'M7 5h10M7 9h10M7 5h3a4 4 0 0 1 0 8H7l7 6.5',
  plus: 'M12 5v14M5 12h14',
  chat: 'M4 5h16v11H11l-5 4v-4H4ZM8 9h8M8 12.5h5',
  photo: 'M5 5h14v14H5ZM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16.5 7.5h.01',
  friends: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.5a3 3 0 0 1 0 5.5M17 14a5.5 5.5 0 0 1 3.5 5',
  play: 'M4 6h16v12H4ZM10.5 9.5v5l4-2.5Z',
  work: 'M3.5 8.5h17V19h-17ZM9 8.5V5h6v3.5M3.5 13h17',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  gift: 'M4 10h16v10H4ZM3 7h18v3H3ZM12 7v13M12 7c-5 0-5-4-2.5-4S12 7 12 7s0-4 2.5-4S17 7 12 7',
  shirt: 'M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3c-1 2-5 2-6 0Z',
  star: 'm12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9Z',
  question: 'M12 17v.01M12 13.5c0-2.5 3-2.5 3-5a3 3 0 0 0-6 0',
  pen: 'M4 20h4L19 9l-4-4L4 16ZM13 7l4 4',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11.5H4ZM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  picture: 'M4 5h16v14H4ZM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
  document: 'M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 16h6',
  close: 'M18 6 6 18M6 6l12 12',
  meals: 'M4 11h16a8 8 0 0 1-5 7.4V20H9v-1.6A8 8 0 0 1 4 11ZM9 7.5c0-1.5 1.5-1.5 1.5-3M13.5 7.5c0-1.5 1.5-1.5 1.5-3',
  health: 'M3 12h4l3-8 4 16 3-8h4',
  bell: 'M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5ZM10 19.5a2.2 2.2 0 0 0 4 0',
  phone: 'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM11 18.5h2',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0',
  heart: 'M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'eye-off': 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4.5 4.5l15 15',
  copy: 'M9 9h11v11H9ZM5 15H4V4h11v1',
  hall: 'M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5M3 20.5h18M12 4.5v16M9.5 13v1.5M14.5 13v1.5',
  house: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5a2 2 0 0 1 4 0V20',
  call: 'M6 3.5h3.5l1.5 5-2 1.5a12 12 0 0 0 5 5l1.5-2 5 1.5V18a2.5 2.5 0 0 1-2.5 2.5C10.5 20.5 3.5 13.5 3.5 6A2.5 2.5 0 0 1 6 3.5Z',
  pin: 'M12 21c4.5-5 7-8.3 7-11.5a7 7 0 0 0-14 0C5 12.7 7.5 16 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  send: 'M12 15V4M8 7.5 12 3.5l4 4M6 11.5H5v9h14v-9h-1',
  lock: 'M5.5 11h13v9.5h-13ZM8 11V7.5a4 4 0 0 1 8 0V11M12 14.5V17',
  save: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
};

export type IconName = keyof typeof paths;
type Props = { name: IconName; size?: number; color?: string; strong?: boolean };

export function Icon({ name, size = 24, color = colors.foreground, strong }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={strong ? 3 : 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
