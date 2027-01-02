import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** While the keyboard is up, and there is little room for anything else. */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const gone = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      shown.remove();
      gone.remove();
    };
  }, []);
  return typing;
}
