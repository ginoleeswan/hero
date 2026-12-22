// Whether the games make a noise. One switch, remembered, shared by all of them.
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOUND_KEY = 'dh_sound_v1';

export function useGameSound(): { sound: boolean; toggleSound: () => void } {
  const [sound, setSound] = useState(true);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SOUND_KEY)
      .then((saved) => {
        if (active) setSound(saved !== 'false');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const toggleSound = useCallback(() => {
    setSound((on) => {
      AsyncStorage.setItem(SOUND_KEY, JSON.stringify(!on)).catch(() => {});
      return !on;
    });
  }, []);
  return { sound, toggleSound };
}
