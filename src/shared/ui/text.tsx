import { Children } from 'react';
import { Text as NativeText, type TextProps } from 'react-native';

const hasFont = /(^|\s)font-/;
const TELUGU = /[\u0C00-\u0C7F]/;

/** The same weight and size in the Telugu lettering, on taller lines. */
const inTelugu = (className: string) =>
  className
    .replace(/(^|\s)font-(display|bold)\b/g, '$1font-te-bold')
    .replace(/(^|\s)font-(semibold|medium)\b/g, '$1font-te-semibold')
    .replace(/(^|\s)font-regular\b/g, '$1font-te-regular')
    .replace(/(^|\s)text-(fine|meta|sub|body|title|heading|name|display)\b/g, '$1text-te-$2');

/** Text in the app's own lettering. Use this, not the one from React Native. */
export function Text({ className = '', ...props }: TextProps) {
  const own = hasFont.test(className) ? className : `font-regular ${className}`;
  const telugu = Children.toArray(props.children).some(
    (part) => typeof part === 'string' && TELUGU.test(part),
  );
  return <NativeText {...props} className={telugu ? inTelugu(own) : own} />;
}
