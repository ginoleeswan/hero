// The part of the window a full-screen, non-scrolling page can actually use:
// everything above the keyboard. Native half; see useVisibleArea.web.ts.
import { useEffect, useState } from 'react';
import { Keyboard, Platform, useWindowDimensions } from 'react-native';

export interface VisibleArea {
  width: number;
  height: number;
  /** How far the visible part has been pushed down the window. Always 0 on native. */
  top: number;
  /** The on-screen keyboard is up. */
  keyboard: boolean;
  /** False until the window has been measured: always true on native. */
  ready: boolean;
}

export function useVisibleArea(): VisibleArea {
  const { width, height } = useWindowDimensions();
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    // iOS announces the keyboard before it moves, so the page can move with it.
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setKeyboard(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboard(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return { width, height: height - keyboard, top: 0, keyboard: keyboard > 0, ready: true };
}
