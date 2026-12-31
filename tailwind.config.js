const { colors } = require('./src/shared/theme/colors');

/** Size, then line height. */
const sizes = {
  fine: ['13px', '17px'],
  meta: ['14px', '20px'],
  sub: ['15px', '21px'],
  body: ['16px', '22px'],
  title: ['17px', '22px'],
  heading: ['22px', '26px'],
  name: ['28px', '32px'],
  display: ['34px', '39px'],
};

/** Telugu has marks above and below its letters, so its lines are taller. */
const forTelugu = (all) =>
  Object.fromEntries(
    Object.entries(all).map(([name, [size]]) => [
      `te-${name}`,
      [size, `${Math.ceil(parseInt(size, 10) * 1.45)}px`],
    ]),
  );

/** @type {import('tailwindcss').Config} */
module.exports = {
  // `Text` puts these together, so Tailwind can't find them by itself.
  safelist: [
    ...Object.keys(sizes).map((size) => `text-te-${size}`),
    'font-te-regular',
    'font-te-semibold',
    'font-te-bold',
  ],
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    // Weights come from separate font files, so `font-semibold` picks a file
    // and the numeric weights are left out.
    fontWeight: {},
    fontFamily: {
      regular: 'Figtree_400Regular',
      medium: 'Figtree_500Medium',
      semibold: 'Figtree_600SemiBold',
      bold: 'Figtree_700Bold',
      display: 'BricolageGrotesque_700Bold',
      // The ones above have no Telugu letters. `Text` changes to these by itself.
      'te-regular': 'AnekTelugu_400Regular',
      'te-semibold': 'AnekTelugu_600SemiBold',
      'te-bold': 'AnekTelugu_700Bold',
    },
    extend: {
      colors,
      fontSize: {
        ...sizes,
        ...forTelugu(sizes),
      },
    },
  },
};
