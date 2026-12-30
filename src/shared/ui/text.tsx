import { Text as NativeText, type TextProps } from 'react-native';

const hasFont = /(^|\s)font-/;

/** Text in the app's own lettering. Use this, not the one from React Native. */
export function Text({ className = '', ...props }: TextProps) {
  return (
    <NativeText
      {...props}
      className={hasFont.test(className) ? className : `font-regular ${className}`}
    />
  );
}
