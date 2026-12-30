const { colors } = require('./src/shared/theme/colors');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors,
      // The whole app uses five text sizes. Weight and colour do the rest.
      fontSize: {
        fine: ['12px', '16px'],
        meta: ['13px', '18px'],
        body: ['15px', '21px'],
        title: ['17px', '24px'],
        heading: ['20px', '28px'],
      },
    },
  },
};
