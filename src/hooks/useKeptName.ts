// The name somebody put on a cover before they had an account, kept on the device until
// there is a profile to put it on.
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cover_name_v1';

export function useKeptName(): {
  name: string;
  setName: (name: string) => void;
  /** It is on a profile now. */
  forget: () => void;
} {
  const [name, show] = useState('');
  useEffect(() => {
    let here = true;
    AsyncStorage.getItem(KEY)
      .then((kept) => here && kept && show((now) => now || kept))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);
  const setName = useCallback((next: string) => {
    show(next);
    void AsyncStorage.setItem(KEY, next.trim()).catch(() => {});
  }, []);
  const forget = useCallback(() => {
    show('');
    void AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);
  return { name, setName, forget };
}
