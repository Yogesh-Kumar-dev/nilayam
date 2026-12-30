/**
 * The only place colours are defined. Tailwind classes (`bg-surface`) and
 * components that take colours as props both read from here, so adding another
 * theme later means changing this file and not the screens.
 */
const colors = {
  background: '#101010',
  surface: '#1C1C1C',
  raised: '#262626',
  foreground: '#F3F5F7',
  muted: '#9E9E9E',
  line: '#2D2D2D',
  outline: '#5C5C5C',
  water: '#7FB2D9',
};

module.exports = { colors };
