const { colors } = require('./src/shared/theme/colors');

/** @type {import('tailwindcss').Config} */
module.exports = {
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
    },
    extend: {
      colors,
      fontSize: {
        fine: ['13px', '17px'],
        meta: ['14px', '20px'],
        sub: ['15px', '21px'],
        body: ['16px', '22px'],
        title: ['17px', '22px'],
        heading: ['22px', '26px'],
        name: ['28px', '32px'],
        display: ['34px', '39px'],
      },
    },
  },
};
